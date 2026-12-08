import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readPdfImages, readPdfPageSizes } from "../packages/pdf/test/read-pdf";

test.use({
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--use-file-for-fake-video-capture=" +
        fileURLToPath(new URL("./fixtures/page.y4m", import.meta.url)),
    ],
  },
});

/** A minimal valid two-page PDF with plain coloured pages. */
function twoPagePdf(): Buffer {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>",
  ];
  for (const colour of ["1 1 0.9", "0.9 1 1"]) {
    const content = `${colour} rg 0 0 300 400 re f`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents ${
        objects.length + 2
      } 0 R >>`,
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

async function seriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
}

/** Sign across the phone's pad with synthetic pointer events. */
async function signOnPhone(phone: Page) {
  const pad = phone.getByRole("img", { name: "Signature pad" });
  await expect(pad).toBeVisible();
  const box = (await pad.boundingBox())!;
  await phone.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.6);
  await phone.mouse.down();
  await phone.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3, {
    steps: 10,
  });
  await phone.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.65, {
    steps: 12,
  });
  await phone.mouse.up();
}

const percent = (value: string) => Number.parseFloat(value) / 100;

test("a signature drawn on the phone is placed on a scan and on an uploaded PDF, and lands where it was put", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(150_000);
  await laptop.setViewportSize({ width: 1440, height: 900 });
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15_000 });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    await context.addInitScript(() => {
      Object.defineProperty(window, "ImageCapture", { value: undefined });
    });
    const phone = await context.newPage();
    await phone.goto((await link.getAttribute("href")) ?? "");
    await phone.getByRole("button", { name: "Start camera" }).click();
    await phone.getByRole("button", { name: "Auto capture" }).click();
    await phone.getByRole("button", { name: "Capture page" }).click();
    const exportPdf = laptop.getByRole("button", {
      name: "Export PDF",
      exact: true,
    });
    await expect(exportPdf).toBeEnabled({ timeout: 30_000 });

    // Sign: the phone switches to its signature pad by itself.
    await laptop
      .getByRole("group", { name: "Page actions" })
      .getByRole("button", { name: "Sign" })
      .click();
    const dialog = laptop.getByRole("dialog", { name: "Sign this page" });
    await expect(dialog).toBeVisible();
    await expect(
      phone.getByRole("heading", { name: "Sign here" }),
    ).toBeVisible();
    const use = dialog.getByRole("button", { name: "Use this signature" });
    await expect(use).toBeDisabled();
    await signOnPhone(phone);
    await expect(use).toBeEnabled();
    expect(await seriousViolations(phone)).toEqual([]);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR)
      await phone.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T36-phone.png"),
      });
    await use.click();

    // Placing: the phone returns to Scan; the box moves with the keyboard.
    const box = dialog.getByRole("group", { name: /^Signature\./ });
    await expect(box).toBeVisible();
    // The page fills its frame, so the box sits over the page and not below it.
    const [frame, pageImage] = await Promise.all([
      dialog.locator(".signature-placer").boundingBox(),
      dialog.getByRole("img", { name: "Page to sign" }).boundingBox(),
    ]);
    expect(Math.abs(pageImage!.height - frame!.height)).toBeLessThan(2);
    await expect(phone.getByRole("heading", { name: "Scanner" })).toBeVisible();
    await expect(dialog).toContainText("not a certified digital signature");
    const before = percent(await box.evaluate((node) => node.style.left));
    await box.focus();
    for (let i = 0; i < 10; i++) await laptop.keyboard.press("ArrowLeft");
    await laptop.keyboard.press("Shift+ArrowUp");
    const after = await box.evaluate((node) => ({
      left: node.style.left,
      top: node.style.top,
    }));
    expect(percent(after.left)).toBeCloseTo(before - 0.1, 3);
    expect(await seriousViolations(laptop)).toEqual([]);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR)
      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T36-laptop-place.png"),
      });
    await dialog.getByRole("button", { name: "Place signature" }).click();
    await expect(dialog).toBeHidden();

    const stamp = laptop.getByRole("img", { name: "Your signature" });
    await expect(stamp).toBeVisible();
    const placed = await stamp.evaluate((node) => ({
      x: Number.parseFloat(node.style.left) / 100,
      y: Number.parseFloat(node.style.top) / 100,
      width: Number.parseFloat(node.style.width) / 100,
      height: Number.parseFloat(node.style.height) / 100,
    }));
    expect(placed.x).toBeCloseTo(percent(after.left), 3);
    expect(placed.y).toBeCloseTo(percent(after.top), 3);

    // The exported PDF draws the signature exactly there.
    await exportPdf.click();
    const drawer = laptop.getByRole("dialog", { name: "Export PDF" });
    await drawer.getByLabel("Target size (KB)").fill("300");
    await drawer.getByRole("button", { name: "Create PDF" }).click();
    const downloadLink = drawer.getByRole("link", { name: "Download PDF" });
    await expect(downloadLink).toBeVisible({ timeout: 30_000 });
    const [scanDownload] = await Promise.all([
      laptop.waitForEvent("download"),
      downloadLink.click(),
    ]);
    const scanPdf = await readFile(await scanDownload.path());
    const [[width, height]] = await readPdfPageSizes(scanPdf);
    const [images] = await readPdfImages(scanPdf);
    expect(images).toHaveLength(2);
    const [a, , , d, e, f] = images[1];
    expect(a).toBeCloseTo(placed.width * width, 0);
    expect(d).toBeCloseTo(placed.height * height, 0);
    expect(e).toBeCloseTo(placed.x * width, 0);
    expect(f).toBeCloseTo((1 - placed.y - placed.height) * height, 0);
    await drawer.getByRole("button", { name: "Close Export PDF" }).click();

    // Sign a PDF reuses the same signature without asking the phone again.
    await laptop.getByLabel("PDF to sign").setInputFiles({
      name: "lease.pdf",
      mimeType: "application/pdf",
      buffer: twoPagePdf(),
    });
    const signPdf = laptop.getByRole("dialog", { name: "Sign a PDF" });
    await expect(signPdf.getByText("Page 1 of 2")).toBeVisible({
      timeout: 15_000,
    });
    await signPdf.getByRole("button", { name: "Next page" }).click();
    await expect(signPdf.getByText("Page 2 of 2")).toBeVisible();
    await expect(
      signPdf.getByRole("img", { name: "Page to sign" }),
    ).toBeVisible();
    await signPdf.getByRole("button", { name: "Sign this page" }).click();
    await expect(signPdf.getByText("Page 2 of 2 · signed")).toBeVisible();
    expect(await seriousViolations(laptop)).toEqual([]);
    await signPdf
      .getByRole("button", { name: "Save signed PDF (1 page)" })
      .click();
    const signedLink = signPdf.getByRole("link", {
      name: "Download signed PDF",
    });
    await expect(signedLink).toBeVisible({ timeout: 15_000 });
    const [signedDownload] = await Promise.all([
      laptop.waitForEvent("download"),
      signedLink.click(),
    ]);
    expect(signedDownload.suggestedFilename()).toBe("lease-signed.pdf");
    const signed = await readFile(await signedDownload.path());
    expect(await readPdfPageSizes(signed)).toEqual([
      [300, 400],
      [300, 400],
    ]);
    const [first, second] = await readPdfImages(signed);
    expect(first).toHaveLength(0);
    expect(second).toHaveLength(1);
    // The default spot is the lower right of the page.
    expect(second[0][4]).toBeGreaterThan(150);
    expect(second[0][5]).toBeLessThan(100);

    // Nothing about the signature is kept on either device.
    for (const device of [laptop, phone]) {
      const stored = await device.evaluate(async () => ({
        local: Object.entries(localStorage),
        session: Object.entries(sessionStorage),
        databases:
          typeof indexedDB.databases === "function"
            ? (await indexedDB.databases()).map((db) => db.name)
            : [],
      }));
      for (const [key, value] of [...stored.local, ...stored.session]) {
        expect(key).toMatch(/^phonebridge\./);
        expect(value.length).toBeLessThan(200);
      }
      // Only the laptop's rejoin certificate (T37) may be in IndexedDB.
      expect(
        stored.databases.filter((name) => name !== "phonebridge.rejoin"),
      ).toEqual([]);
    }
  } finally {
    await context.close();
  }
});
