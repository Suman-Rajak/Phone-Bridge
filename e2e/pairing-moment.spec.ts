import { settleEntrance } from "./settle-entrance";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** The production preview server from playwright.config.ts. */
const preview = "http://127.0.0.1:4174/";
const pixel =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";

test("pairing shows a centred QR quickly and announces the connection on both screens", async ({
  page: warmup,
  browser,
}) => {
  test.setTimeout(60_000);
  // Measure the production build. Load it once so the browser has the
  // static files cached, as a returning visitor would.
  await warmup.goto(preview);
  await expect(
    warmup.getByRole("img", { name: "Pairing QR code" }),
  ).toBeVisible({
    timeout: 15_000,
  });
  await warmup.close();

  const laptopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const phoneContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    userAgent: pixel,
  });
  try {
    const laptop = await laptopContext.newPage();
    await laptop.goto(preview);
    const qrMs = await laptop
      .waitForFunction(
        () => {
          const image = document.querySelector<HTMLImageElement>(
            'img[alt="Pairing QR code"]',
          );
          return image?.complete && image.naturalWidth > 0
            ? performance.now()
            : false;
        },
        null,
        { polling: "raf", timeout: 15_000 },
      )
      .then((handle) => handle.jsonValue() as Promise<number>);
    await expect(
      laptop.getByRole("heading", {
        name: "Scan with your phone camera. No app needed.",
      }),
    ).toBeVisible();
    await expect(laptop.getByText("Waiting for your phone")).toBeVisible();
    const card = await laptop.locator(".pairing-card").boundingBox();
    expect(Math.abs(card!.x + card!.width / 2 - 720)).toBeLessThan(8);
    await settleEntrance(laptop);
    const { violations } = await new AxeBuilder({ page: laptop }).analyze();
    expect(
      violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      ),
    ).toEqual([]);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T06-home-laptop.png"),
      });
    }

    const href = (await laptop
      .getByRole("link", { name: "Open pairing link" })
      .getAttribute("href"))!;
    const phone = await phoneContext.newPage();
    const scanned = Date.now();
    await phone.goto(href);
    await expect(
      laptop.getByRole("heading", { name: "Connected to Pixel 8" }),
    ).toBeVisible({
      timeout: 15_000,
    });
    const connectMs = Date.now() - scanned;
    await expect(
      phone.getByText(
        /^Connected to (Windows PC|Mac|Linux computer|Chromebook|Laptop)$/,
      ),
    ).toBeVisible();
    // A deliberate reopen belongs to the user, even during the initial notice.
    const deviceMenu = laptop.locator(".device-menu .popover-trigger");
    await deviceMenu.click();
    await expect(deviceMenu).toHaveAttribute("aria-expanded", "false");
    await deviceMenu.click();
    await expect(deviceMenu).toHaveAttribute("aria-expanded", "true");
    // The phone lands straight in Scan.
    await expect(
      phone.getByRole("heading", { level: 1, name: "Scanner" }),
    ).toBeVisible();
    await expect(
      phone.getByRole("button", { name: "Scan", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await laptop.screenshot({
        path: join(
          process.env.PLAYWRIGHT_EVIDENCE_DIR,
          "T06-connected-laptop.png",
        ),
      });
      await phone.screenshot({
        path: join(
          process.env.PLAYWRIGHT_EVIDENCE_DIR,
          "T06-connected-phone.png",
        ),
      });
      await writeFile(
        join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "pairing-timings.json"),
        JSON.stringify({ qrMs, connectMs }),
      );
    }
    await test.info().attach("Pairing timings", {
      body: JSON.stringify({ qrMs, connectMs }),
      contentType: "application/json",
    });
    // Only catch hangs here: parallel tests share the CPU. The 1 s and 5 s
    // targets are measured alone (docs/test/results/pairing-moment.md).
    expect(qrMs).toBeLessThan(5000);
    expect(connectMs).toBeLessThan(10_000);
    // The banner clears itself after a few seconds.
    await expect(phone.getByText(/^Connected to /)).toBeHidden({
      timeout: 6000,
    });
    await laptop.waitForTimeout(
      Math.max(0, 6300 - (Date.now() - scanned - connectMs)),
    );
    await expect(deviceMenu).toHaveAttribute("aria-expanded", "true");
  } finally {
    await phoneContext.close();
    await laptopContext.close();
  }
});
