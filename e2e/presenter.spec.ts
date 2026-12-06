import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/** A minimal valid PDF whose pages are filled with one RGB colour each. */
function colourPdf(colours: readonly [number, number, number][]): Buffer {
  const objects: string[] = [];
  const kids = colours.map((_, i) => `${3 + i * 2} 0 R`).join(" ");
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${colours.length} >>`);
  for (const [r, g, b] of colours) {
    const content = `${r} ${g} ${b} rg 0 0 320 180 re f`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 320 180] /Contents ${
        objects.length + 2
      } 0 R >>`,
    );
    objects.push(
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
  }
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets)
    body += `${String(offset).padStart(10, "0")} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}

async function slideColour(laptop: Page) {
  return laptop.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>(
      ".slide-frame canvas[role=img]",
    )!;
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    const context = probe.getContext("2d")!;
    context.drawImage(
      canvas,
      canvas.width / 2,
      canvas.height / 2,
      1,
      1,
      0,
      0,
      1,
      1,
    );
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return r > 200 && g < 60 && b < 60
      ? "red"
      : g > 200 && r < 60
        ? "green"
        : b > 200 && r < 60
          ? "blue"
          : `${r},${g},${b}`;
  });
}

/** Centroid of laser pixels as a fraction of the slide frame. */
async function laserCentre(laptop: Page) {
  return laptop.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>(".laser-layer")!;
    const { width, height } = canvas;
    const data = canvas
      .getContext("2d")!
      .getImageData(0, 0, width, height).data;
    let x = 0,
      y = 0,
      n = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3] > 200) {
        const p = i / 4;
        x += p % width;
        y += Math.floor(p / width);
        n++;
      }
    return n ? { x: x / n / width, y: y / n / height, n } : null;
  });
}

test("presenter changes slides from phone and keyboard, goes full screen, and points the laser over rt", async ({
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
    await page.addInitScript(() => {
      const target = window as typeof window & {
        __pbTestSensor: { yaw: number; pitch: number };
        __pbPointerSends: Record<string, number>;
      };
      Object.defineProperty(navigator, "vibrate", {
        value: () => {
          document.body.dataset.pulses = String(
            Number(document.body.dataset.pulses || 0) + 1,
          );
          return true;
        },
      });
      let heldLocks = 0;
      Object.defineProperty(navigator, "wakeLock", {
        value: {
          request: async () => {
            document.body.dataset.lock = String(++heldLocks);
            return Object.assign(new EventTarget(), {
              released: false,
              release: async () => {
                document.body.dataset.lock = String(--heldLocks);
              },
            });
          },
        },
      });
      target.__pbTestSensor = { yaw: 0, pitch: 0 };
      target.__pbPointerSends = {};
      const send = RTCDataChannel.prototype.send as (
        this: RTCDataChannel,
        data: unknown,
      ) => void;
      RTCDataChannel.prototype.send = function (
        this: RTCDataChannel,
        data: unknown,
      ) {
        if (typeof data === "string" && data.includes('"pointer.sample"'))
          target.__pbPointerSends[this.label] =
            (target.__pbPointerSends[this.label] ?? 0) + 1;
        send.call(this, data);
      } as RTCDataChannel["send"];
    });
    await page.goto((await link.getAttribute("href"))!);
    await expect(laptop.getByText("Verification code")).toBeVisible({
      timeout: 15000,
    });

    await page.getByRole("button", { name: "Present", exact: true }).click();
    await expect(
      laptop.getByRole("button", { name: "Present a PDF" }),
    ).toBeVisible();
    await laptop.getByLabel("PDF to present").setInputFiles({
      name: "deck.pdf",
      mimeType: "application/pdf",
      buffer: colourPdf([
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]),
    });
    const counter = laptop
      .locator(".presenter-heading")
      .getByText(/Slide \d of 3/);
    await expect(counter).toHaveText("Slide 1 of 3", { timeout: 15000 });
    await expect.poll(() => slideColour(laptop)).toBe("red");
    await expect(page.getByText("1 / 3")).toBeVisible();
    await expect(page.locator("body")).toHaveAttribute("data-lock", "1");
    await expect(page.getByRole("timer")).toHaveText("00:00");
    await page.getByLabel("Presentation timer").selectOption("10");
    await expect(page.getByRole("timer")).toHaveText("10:00");
    await expect(
      page.getByRole("img", { name: "Current slide" }),
    ).toBeVisible();
    const preview = page.getByRole("img", { name: "Next slide" });
    await expect(preview).toBeVisible();
    await laptop.evaluate(() => {
      if (!PerformanceObserver.supportedEntryTypes.includes("longtask")) return;
      document.body.dataset.longTasks = "0";
      const observer = new PerformanceObserver((list) => {
        const count = list.getEntries().filter((e) => e.duration > 50).length;
        document.body.dataset.longTasks = String(
          Number(document.body.dataset.longTasks) + count,
        );
      });
      observer.observe({ type: "longtask" });
    });

    await page.getByRole("button", { name: "Next" }).click();
    await expect(counter).toHaveText("Slide 2 of 3");
    await expect.poll(() => slideColour(laptop)).toBe("green");
    await expect(page.getByText("2 / 3")).toBeVisible();
    await expect(page.locator("body")).toHaveAttribute("data-pulses", "1");
    await expect
      .poll(() =>
        preview.evaluate(async (node) => {
          const img = node as HTMLImageElement;
          await img.decode();
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(img, 0, 0, 1, 1);
          const bytes = (await (await fetch(img.src)).blob()).size;
          return ctx.getImageData(0, 0, 1, 1).data[2] > 200 && bytes <= 40000;
        }),
      )
      .toBe(true);
    const tasks = await laptop.locator("body").getAttribute("data-long-tasks");
    if (tasks !== null && process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await writeFile(
        join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T34-long-tasks.txt"),
        tasks,
      );
    }
    if (tasks !== null)
      await test.info().attach("Slide change long tasks", {
        body: tasks,
        contentType: "text/plain",
      });
    await expect(page.getByRole("timer")).not.toHaveText("10:00");
    await laptop.keyboard.press("ArrowRight");
    await expect(counter).toHaveText("Slide 3 of 3");
    await expect.poll(() => slideColour(laptop)).toBe("blue");
    await expect(page.getByText("3 / 3")).toBeVisible();
    await expect(page.getByText("End of deck")).toBeVisible();
    await laptop.keyboard.press("ArrowRight");
    await expect(counter).toHaveText("Slide 3 of 3");
    await laptop.keyboard.press("ArrowLeft");
    await expect(counter).toHaveText("Slide 2 of 3");
    await page.getByRole("button", { name: "Previous" }).click();
    await expect(counter).toHaveText("Slide 1 of 3");

    await laptop.getByRole("button", { name: "Full screen" }).click();
    await expect
      .poll(() =>
        laptop.evaluate(() => document.fullscreenElement?.className ?? ""),
      )
      .toContain("presenter-stage");
    await laptop.keyboard.press("PageDown");
    await expect(counter).toHaveText("Slide 2 of 3");
    await laptop.getByRole("button", { name: "Exit full screen" }).click();
    await expect
      .poll(() => laptop.evaluate(() => document.fullscreenElement))
      .toBeNull();

    const stage = laptop.locator(".presenter-stage");
    // Browsers with DeviceOrientationEvent.requestPermission ask from a tap first.
    const enable = page.getByRole("button", { name: "Turn on laser pointer" });
    const laserButton = page.getByRole("button", { name: "Hold for laser" });
    await expect(enable.or(laserButton)).toBeVisible();
    if (await enable.isVisible()) await enable.click();
    await laserButton.hover();
    await page.mouse.down();
    await expect(stage).toHaveAttribute("data-laser", "on");
    await expect
      .poll(async () => (await laserCentre(laptop))?.x ?? -1)
      .toBeCloseTo(0.5, 1);
    const rtSends = () =>
      page.evaluate(
        () =>
          (
            window as typeof window & {
              __pbPointerSends: Record<string, number>;
            }
          ).__pbPointerSends.rt ?? 0,
      );
    // The control channel can centre the dot before the first aim sets the sensor origin.
    await expect.poll(rtSends).toBeGreaterThan(0);
    // 7.5° right is a quarter of the 30° sweep; 2° up moves 2/30 of the width.
    await page.evaluate(() => {
      const sensor = (
        window as typeof window & {
          __pbTestSensor: { yaw: number; pitch: number };
        }
      ).__pbTestSensor;
      sensor.yaw = 7.5;
      sensor.pitch = 2;
    });
    await expect
      .poll(async () => (await laserCentre(laptop))?.x ?? -1, { timeout: 8000 })
      .toBeGreaterThan(0.72);
    const aimed = (await laserCentre(laptop))!;
    expect(aimed.x).toBeLessThan(0.78);
    const frame = await laptop
      .locator(".laser-layer")
      .evaluate((node) => node.getBoundingClientRect());
    const expectedY = 0.5 - ((frame.width / 30) * 2) / frame.height;
    expect(Math.abs(aimed.y - expectedY)).toBeLessThan(0.04);

    const before = await rtSends();
    await page.waitForTimeout(1000);
    // Target 60 Hz; half that still proves streaming on a loaded CI machine.
    expect((await rtSends()) - before).toBeGreaterThanOrEqual(30);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T19-laptop.png"),
      });
      await page.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T19-phone.png"),
      });
    }
    await page.mouse.up();
    await expect(stage).toHaveAttribute("data-laser", "off");

    const sends = await page.evaluate(
      () =>
        (window as typeof window & { __pbPointerSends: Record<string, number> })
          .__pbPointerSends,
    );
    expect(sends.rt).toBeGreaterThan(30);
    expect(Object.keys(sends)).toEqual(["rt"]);

    for (const device of [laptop, page]) {
      const { violations } = await new AxeBuilder({ page: device }).analyze();
      expect(
        violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        ),
      ).toEqual([]);
    }
    await page.setViewportSize({ width: 360, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
    await page.getByRole("button", { name: "Scan", exact: true }).click();
    await expect(page.locator("body")).toHaveAttribute("data-lock", "0");
  } finally {
    await phone.close();
  }
});

test("presenter opens a verified phone deck on slide one and clears it on disconnect", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90000);
  await laptop.setViewportSize({ width: 1440, height: 900 });
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15000 });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  try {
    const phone = await context.newPage();
    await phone.addInitScript(() => {
      Object.defineProperty(navigator, "vibrate", { value: undefined });
      Object.defineProperty(navigator, "wakeLock", { value: undefined });
    });
    await phone.goto((await link.getAttribute("href"))!);
    await phone
      .getByRole("button", { name: "Present", exact: true })
      .click({ timeout: 15000 });
    const input = phone.getByLabel("Slides from this phone");
    await input.setInputFiles({
      name: "bad.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("not a PDF"),
    });
    await expect(phone.getByRole("alert")).toHaveText(
      "Choose a PDF to present your slides.",
    );
    await input.evaluate((element) => {
      const picker = element as HTMLInputElement;
      const selection = new DataTransfer();
      selection.items.add(
        new File(["%PDF-", new Uint8Array(50_000_000)], "large.pdf", {
          type: "application/pdf",
        }),
      );
      picker.files = selection.files;
      picker.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await expect(phone.getByRole("alert")).toHaveText(
      "Choose a PDF that’s 50 MB or smaller.",
    );
    await laptop.getByRole("button", { name: "Scan", exact: true }).click();
    const chooser = phone.waitForEvent("filechooser");
    await phone
      .getByRole("button", { name: "Open slides from this phone" })
      .click();
    await (
      await chooser
    ).setFiles("apps/web/public/demo/phonebridge-sample-slides.pdf");
    const counter = laptop
      .locator(".presenter-heading")
      .getByText(/Slide \d of 5/);
    await expect(counter).toHaveText("Slide 1 of 5", { timeout: 15000 });
    await expect(phone.getByRole("alert")).toHaveCount(0);
    await phone.getByRole("button", { name: "Next", exact: true }).click();
    await expect(counter).toHaveText("Slide 2 of 5");
    await expect(
      laptop.getByRole("img", { name: "Slide 2 of 5" }),
    ).toBeVisible();
    await expect(phone.getByText("2 / 5")).toBeVisible();
    await expect(
      phone.getByRole("img", { name: "Current slide" }),
    ).toBeVisible();
    await expect(phone.getByRole("img", { name: "Next slide" })).toBeVisible();
    await expect(
      phone.getByText("Tap occasionally to keep your screen awake."),
    ).toBeVisible();
    for (const [side, page] of [
      ["laptop", laptop],
      ["phone", phone],
    ] as const) {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => v.id),
      ).toEqual([]);
      const dir = process.env.PLAYWRIGHT_EVIDENCE_DIR;
      if (dir) {
        await mkdir(dir, { recursive: true });
        await page.screenshot({
          path: join(dir, "T34-" + side + ".png"),
          mask: [page.getByText(/^\d{4}$/)],
          maskColor: "#465375",
        });
      }
    }
    await phone.close();
    await expect(
      laptop.getByRole("button", { name: "Present a PDF" }),
    ).toBeVisible({ timeout: 15000 });
    await expect(counter).toHaveCount(0);
  } finally {
    await context.close();
  }
});
