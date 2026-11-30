import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

type ClipboardMock = {
  focused: boolean;
  next: Blob | null;
  writes: { type: string; width: number; height: number }[];
};
type TestWindow = typeof window & { testClipboard: ClipboardMock };

/** Replace the system clipboard so tests never touch the real one. */
async function mockClipboard(page: Page) {
  await page.addInitScript(() => {
    const state: ClipboardMock = { focused: true, next: null, writes: [] };
    (window as TestWindow).testClipboard = state;
    Object.defineProperty(document, "hasFocus", { value: () => state.focused });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        readText: async () => "",
        read: async () =>
          state.next
            ? [new ClipboardItem({ [state.next.type]: state.next })]
            : [],
        write: async (items: ClipboardItem[]) => {
          for (const item of items)
            for (const type of item.types) {
              const bitmap = await createImageBitmap(await item.getType(type));
              state.writes.push({
                type,
                width: bitmap.width,
                height: bitmap.height,
              });
            }
        },
      },
    });
  });
}

/** Draw a test image in the browser and return its bytes. */
async function makeImage(
  page: Page,
  type: string,
  width: number,
  height: number,
) {
  const base64 = await page.evaluate(
    async ([mime, w, h]) => {
      const canvas = new OffscreenCanvas(w, h);
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#c0392b";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#2471a3";
      context.fillRect(0, 0, w / 2, h / 2);
      const blob = await canvas.convertToBlob({ type: mime });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = "";
      for (const byte of bytes) text += String.fromCharCode(byte);
      return btoa(text);
    },
    [type, width, height] as const,
  );
  return Buffer.from(base64, "base64");
}

test("image clipboard copies phone images on the laptop and downloads laptop images on the phone", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90_000);
  await laptop.setViewportSize({ width: 1440, height: 900 });
  await mockClipboard(laptop);
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15_000 });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    acceptDownloads: true,
  });
  try {
    const phone = await context.newPage();
    await phone.goto((await link.getAttribute("href"))!);
    await expect(laptop.getByText("Verification code")).toBeVisible({
      timeout: 15_000,
    });
    await phone.getByRole("button", { name: "Clipboard", exact: true }).click();

    // A JPEG from the phone lands on the laptop clipboard as a PNG.
    const jpeg = await makeImage(laptop, "image/jpeg", 64, 48);
    await phone.getByLabel("Image to share").setInputFiles({
      name: "../../evil<name>.jpg",
      mimeType: "image/jpeg",
      buffer: jpeg,
    });
    await expect(
      phone.getByRole("img", { name: "Image ready to send" }),
    ).toBeVisible();
    await phone.getByRole("button", { name: "Send image" }).click();
    await expect(
      laptop.getByText("Image copied to your clipboard."),
    ).toBeVisible({
      timeout: 15_000,
    });
    await expect(phone.getByText("Image sent.")).toBeVisible();
    expect(
      await laptop.evaluate(() => (window as TestWindow).testClipboard.writes),
    ).toEqual([{ type: "image/png", width: 64, height: 48 }]);
    await expect(
      laptop.getByRole("img", { name: "Image received from your phone" }),
    ).toBeVisible();

    // An unfocused laptop asks before copying.
    await laptop.evaluate(() => {
      (window as TestWindow).testClipboard.focused = false;
    });
    await phone.getByLabel("Image to share").setInputFiles({
      name: "second.png",
      mimeType: "image/png",
      buffer: await makeImage(laptop, "image/png", 30, 20),
    });
    await phone.getByRole("button", { name: "Send image" }).click();
    await expect(
      laptop.getByText("Image received from your phone."),
    ).toBeVisible({
      timeout: 15_000,
    });
    await laptop.getByRole("button", { name: "Copy image" }).click();
    await expect(
      laptop.getByText("Image copied to your clipboard."),
    ).toBeVisible();
    expect(
      await laptop.evaluate(() =>
        (window as TestWindow).testClipboard.writes.at(-1),
      ),
    ).toEqual({ type: "image/png", width: 30, height: 20 });

    // Unsupported types never leave the phone.
    await phone.getByLabel("Image to share").setInputFiles({
      name: "drawing.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    });
    await expect(
      phone.getByText("Share a PNG, JPEG, GIF or WebP image up to 20 MB."),
    ).toBeVisible();

    // The laptop pastes an image and the phone downloads it.
    const png = await makeImage(laptop, "image/png", 40, 40);
    await laptop.evaluate((bytes: number[]) => {
      (window as TestWindow).testClipboard.next = new Blob(
        [new Uint8Array(bytes)],
        { type: "image/png" },
      );
    }, Array.from(png));
    await laptop.getByRole("button", { name: "Paste from laptop" }).click();
    await laptop.getByRole("button", { name: "Send image" }).click();
    const received = phone.getByRole("img", {
      name: "Image received from your laptop",
    });
    await expect(received).toBeVisible({ timeout: 15_000 });
    const [download] = await Promise.all([
      phone.waitForEvent("download"),
      phone.getByRole("link", { name: "Download image" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("clipboard-image.png");
    expect((await readFile((await download.path())!)).equals(png)).toBe(true);

    const photo = await makeImage(phone, "image/png", 4001, 4000);
    await laptop.evaluate(() => {
      (window as TestWindow).testClipboard.focused = true;
    });
    await phone.getByLabel("Image to share").setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: photo,
    });
    await phone.getByRole("button", { name: "Send image" }).click();
    const incoming = laptop.getByRole("region", { name: "Received image" });
    await expect(
      incoming.getByText(
        "This image exceeds 16 megapixels. Download it to view it.",
      ),
    ).toBeVisible();
    await expect(incoming.getByRole("img")).toHaveCount(0);
    await expect(
      incoming.getByRole("button", { name: "Copy image" }),
    ).toHaveCount(0);
    expect(
      await laptop.evaluate(
        () => (window as TestWindow).testClipboard.writes.length,
      ),
    ).toBe(2);
    const [original] = await Promise.all([
      laptop.waitForEvent("download"),
      incoming.getByRole("link", { name: "Download image" }).click(),
    ]);
    expect(await readFile((await original.path())!)).toEqual(photo);

    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T23-laptop.png"),
      });
      await phone.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T23-phone.png"),
      });
    }
    for (const device of [laptop, phone]) {
      const { violations } = await new AxeBuilder({ page: device }).analyze();
      expect(
        violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        ),
      ).toEqual([]);
    }
    await phone.setViewportSize({ width: 360, height: 844 });
    expect(
      await phone.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  } finally {
    await context.close();
  }
});
