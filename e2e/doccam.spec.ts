import { writeFile, mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
test.use({
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--enable-unsafe-swiftshader",
      "--use-file-for-fake-video-capture=" +
        fileURLToPath(new URL("./fixtures/page.y4m", import.meta.url)),
    ],
  },
});
test("doccam shares and flattens a page, handles graphics loss, and releases the camera", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90_000);
  await laptop.setViewportSize({ width: 1440, height: 900 });
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15000 });
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  try {
    const page = await phone.newPage();
    await page.goto((await link.getAttribute("href"))!);
    await page.getByRole("button", { name: "Live", exact: true }).click();
    // Measure the DOM transitions on the browser clock. The test runner may
    // observe the first flattened frame late when other browsers are busy.
    const intro = await laptop.evaluateHandle(() => ({
      duration: new Promise<number>((resolve) => {
        let started: number | undefined;
        const observer = new MutationObserver(() => {
          const panel = document.querySelector(".live-page");
          if (
            started === undefined &&
            panel?.querySelector('[role="status"]')?.textContent ===
              "Page flattened"
          )
            started = performance.now();
          if (
            started !== undefined &&
            panel?.querySelector('.live-feed[data-compare="false"]')
          ) {
            observer.disconnect();
            resolve(performance.now() - started);
          }
        });
        observer.observe(document.body, {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
      }),
    }));
    await page.getByRole("button", { name: "Share live camera" }).click();
    await expect(laptop.getByText("Page flattened")).toBeVisible({
      timeout: 35000,
    });
    // The session opens on the before/after view with the tracked outline.
    const compare = laptop.getByRole("button", { name: "Before and after" });
    await expect(compare).toHaveAttribute("aria-pressed", "true");
    await expect(laptop.getByLabel("Live camera view")).toBeVisible();
    await expect
      .poll(() =>
        laptop.locator(".live-outline").evaluate((node) => {
          const outline = node as HTMLCanvasElement;
          const { data } = outline
            .getContext("2d")!
            .getImageData(0, 0, outline.width, outline.height);
          let lit = 0;
          for (let i = 3; i < data.length; i += 4) if (data[i] > 200) lit++;
          return lit;
        }),
      )
      .toBeGreaterThan(200);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T17-before-after.png"),
      });
    }
    // Untouched, the clean view takes over about ten seconds after flatten.
    await expect(compare).toHaveAttribute("aria-pressed", "false", {
      timeout: 15_000,
    });
    expect(await intro.evaluate((record) => record.duration)).toBeGreaterThan(
      8_000,
    );
    await expect(laptop.locator(".live-feed")).toHaveAttribute(
      "data-compare",
      "false",
    );
    // The user can bring it back and drag the split.
    await compare.click();
    await expect(compare).toHaveAttribute("aria-pressed", "true");
    const paneWidth = () =>
      laptop
        .locator(".live-raw")
        .evaluate((node) => node.getBoundingClientRect().width);
    const even = await paneWidth();
    await laptop.getByLabel("Before and after split").fill("30");
    await expect.poll(paneWidth).toBeLessThan(even * 0.75);
    await compare.click();
    await expect(compare).toHaveAttribute("aria-pressed", "false");
    const canvas = laptop.getByRole("img", { name: "Flattened live page" });
    const image = await canvas.screenshot();
    const measurements = await laptop.evaluate(async (base64) => {
      const source =
        document.querySelector<HTMLVideoElement>(".live-page video")!;
      const picture = new Image();
      picture.src = "data:image/png;base64," + base64;
      await picture.decode();
      function sample(input: CanvasImageSource) {
        const surface = document.createElement("canvas");
        surface.width = surface.height = 100;
        const ctx = surface.getContext("2d")!;
        ctx.drawImage(input, 0, 0, 100, 100);
        return ctx.getImageData(5, 5, 1, 1).data[0];
      }
      return { raw: sample(source), flattened: sample(picture) };
    }, image.toString("base64"));
    expect(measurements.flattened).toBeGreaterThan(measurements.raw + 60);
    const samples = await canvas.evaluate(async (node) => {
      const gl = (node as HTMLCanvasElement).getContext("webgl2")!;
      const result: number[][][] = [];
      const elapsed = performance.now();
      while (performance.now() - elapsed < 2000) {
        const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
        const matrix = gl.getUniform(
          program,
          gl.getUniformLocation(program, "source")!,
        ) as Float32Array;
        result.push(
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([u, v]) => {
            const z = matrix[2] * u + matrix[5] * v + matrix[8];
            return [
              (matrix[0] * u + matrix[3] * v + matrix[6]) / z,
              (matrix[1] * u + matrix[4] * v + matrix[7]) / z,
            ];
          }),
        );
        await new Promise((r) => setTimeout(r, 200));
      }
      return result;
    });
    const expected = [
      [52, 32],
      [269, 43],
      [252, 215],
      [40, 198],
    ];
    let maxError = 0,
      maxJitter = 0;
    for (const sample of samples)
      sample.forEach(([x, y], i) => {
        maxError = Math.max(
          maxError,
          Math.hypot(x * 320 - expected[i][0], y * 240 - expected[i][1]) / 400,
        );
        for (const other of samples)
          maxJitter = Math.max(
            maxJitter,
            Math.hypot((x - other[i][0]) * 320, (y - other[i][1]) * 240) / 400,
          );
      });
    expect(samples.length).toBeGreaterThan(3);
    expect(maxError).toBeLessThan(0.02);
    expect(maxJitter).toBeLessThan(0.01);
    await test.info().attach("Tracking measurements", {
      body: JSON.stringify({
        samples: samples.length,
        maxCornerErrorFraction: maxError,
        maxJitterFraction: maxJitter,
      }),
      contentType: "application/json",
    });
    await page.getByRole("button", { name: "Lock page" }).click();
    await expect(laptop.getByText("Page locked")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Lock page", pressed: true }),
    ).toBeVisible();
    await expect(page.getByText("Page locked on your laptop")).toBeVisible();
    const pipButton = laptop.getByRole("button", { name: "Pop out" });
    if (await laptop.evaluate(() => "documentPictureInPicture" in window)) {
      await pipButton.click();
      await expect
        .poll(() =>
          laptop.evaluate(() => {
            const api = (
              window as typeof window & {
                documentPictureInPicture: { window: Window | null };
              }
            ).documentPictureInPicture;
            return api.window?.document.querySelector("video")?.videoWidth ?? 0;
          }),
        )
        .toBeGreaterThan(0);
      await laptop.getByRole("button", { name: "Close pop-out" }).click();
    }
    await laptop.evaluate(() =>
      Object.defineProperty(window, "documentPictureInPicture", {
        value: undefined,
        configurable: true,
      }),
    );
    const [popup] = await Promise.all([
      laptop.waitForEvent("popup"),
      laptop.getByRole("button", { name: "Pop out" }).click(),
    ]);
    await expect
      .poll(() =>
        popup
          .locator("video")
          .evaluate((v) => (v as HTMLVideoElement).videoWidth),
      )
      .toBeGreaterThan(0);
    await popup.close();
    await expect(laptop.getByRole("button", { name: "Pop out" })).toBeVisible();
    for (const device of [laptop, page]) {
      const { violations } = await new AxeBuilder({ page: device }).analyze();
      expect(
        violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        ),
      ).toEqual([]);
    }
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await writeFile(
        join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "tracking.json"),
        JSON.stringify({ maxError, maxJitter, samples: samples.length }),
      );

      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T17-laptop.png"),
      });
      await page.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T17-phone.png"),
      });
    }
    await page.setViewportSize({ width: 360, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
    await page.getByRole("button", { name: "Lock page" }).click();
    await expect(laptop.getByText("Page flattened")).toBeVisible();
    const lost = await canvas.evaluate((node) => {
      const ext = (node as HTMLCanvasElement)
        .getContext("webgl2")
        ?.getExtension("WEBGL_lose_context");
      ext?.loseContext();
      return Boolean(ext);
    });
    if (lost) await expect(laptop.getByLabel("Live camera view")).toBeVisible();
    await page.getByRole("button", { name: "Stop sharing" }).click();
    // The phone is still on Live, so the laptop stays on the camera tool.
    await expect(laptop.getByText("No live camera yet")).toBeVisible({
      timeout: 15000,
    });
  } finally {
    await phone.close();
  }
});
