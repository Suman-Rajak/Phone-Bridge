import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { join } from "node:path";
import { mkdir } from "node:fs/promises";
import { settleEntrance } from "./settle-entrance";

test("show-on-screen replaces a steady scan exactly once per page", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90000);
  await laptop.setViewportSize({ width: 1440, height: 900 });
  await laptop.addInitScript(() =>
    Object.defineProperty(window, "documentPictureInPicture", {
      value: undefined,
    }),
  );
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
      Object.defineProperty(window, "ImageCapture", { value: undefined });
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d")!;
        function paint() {
          const second = document.body.dataset.sheet === "two";
          ctx.fillStyle = "#253048";
          ctx.fillRect(0, 0, 640, 480);
          ctx.fillStyle = "white";
          ctx.fillRect(164, 24, 312, 432);
          ctx.fillStyle = second ? "#164dcc" : "#14203b";
          ctx.font = "bold 30px sans-serif";
          ctx.fillText(second ? "Second page" : "First page", 192, 90);
          for (let i = 0; i < 10; i++)
            ctx.fillRect(
              192,
              130 + i * 26,
              second && i % 2 === 0 ? 85 : 236,
              second ? 9 : 4,
            );
        }
        paint();
        const stream = canvas.captureStream(15);
        const timer = setInterval(() => {
          if (stream.active) paint();
          else clearInterval(timer);
        }, 65);
        return stream;
      };
    });
    await phone.goto((await link.getAttribute("href"))!);
    const toggle = laptop.getByRole("switch", { name: "Show on screen" });
    await expect(toggle).toBeVisible({ timeout: 15000 });
    await expect(
      laptop.getByRole("button", { name: "Live camera" }),
    ).toHaveCount(0);
    await expect(
      phone.getByRole("button", { name: "Live", exact: true }),
    ).toHaveCount(0);
    await toggle.click();
    await phone.getByRole("button", { name: "Start camera" }).click();
    await expect(phone.getByText("Showing on your laptop")).toBeVisible();
    const tray = laptop
      .getByRole("list", { name: "Scan pages" })
      .getByRole("listitem");
    const image = laptop.locator(".screen-frame img").last();
    await expect(image).toBeVisible({ timeout: 25000 });
    const first = await image.getAttribute("src");
    expect(
      await image.evaluate((img) => (img as HTMLImageElement).naturalHeight),
    ).toBeGreaterThan(350);
    await laptop.waitForTimeout(10000);
    await expect(tray).toHaveCount(1);
    await phone.getByRole("button", { name: "Pause", exact: true }).click();
    await phone.evaluate(() => {
      document.body.dataset.sheet = "two";
    });
    await phone.waitForTimeout(1000);
    await expect(tray).toHaveCount(1);
    await phone.evaluate(() => {
      document.body.dataset.sheet = "one";
    });
    await phone.waitForTimeout(300);
    await phone.getByRole("button", { name: "Resume" }).click();
    await phone.waitForTimeout(1000);
    await expect(tray).toHaveCount(1);
    const start = Date.now();
    await phone.evaluate(() => {
      document.body.dataset.sheet = "two";
    });
    await expect(tray).toHaveCount(2, { timeout: 3000 });
    await expect(image).not.toHaveAttribute("src", first!, { timeout: 3000 });
    await expect(image).toBeVisible();
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThanOrEqual(3000);
    await test.info().attach("Page replacement", {
      body: String(elapsed) + " ms",
      contentType: "text/plain",
    });
    await laptop.keyboard.press("ArrowLeft");
    await expect(tray.first().getByRole("button")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await tray.last().getByRole("button").click();
    await expect(tray.last().getByRole("button")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await laptop
      .getByRole("button", { name: "Fullscreen", exact: true })
      .click();
    await expect
      .poll(() => laptop.evaluate(() => document.fullscreenElement?.className))
      .toBe("screen-frame");
    await laptop.evaluate(() => document.exitFullscreen());
    const opened = laptop.waitForEvent("popup");
    await laptop.getByRole("button", { name: "Pop out" }).click();
    const popup = await opened;
    await expect(
      popup.getByRole("img", { name: "Scanned document" }),
    ).toBeVisible();
    await popup.keyboard.press("ArrowLeft");
    await expect(tray.first().getByRole("button")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await popup.close();
    for (const [device, page] of [
      ["laptop", laptop],
      ["phone", phone],
    ] as const) {
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme });
        await settleEntrance(page);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations
            .filter((v) => v.impact === "serious" || v.impact === "critical")
            .map((v) => [v.id, v.nodes.map((n) => n.target)]),
        ).toEqual([]);
        const dir = process.env.PLAYWRIGHT_EVIDENCE_DIR;
        if (dir) {
          await mkdir(dir, { recursive: true });
          await page.screenshot({
            path: join(dir, "T32-" + device + "-" + colorScheme + ".png"),
            mask: [page.getByText(/^\d{4}$/)],
            maskColor: "#465375",
          });
        }
      }
    }
    await expect(tray).toHaveCount(2);
    await toggle.click();
    await expect(
      phone.getByRole("button", { name: "Auto capture" }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
