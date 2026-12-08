import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/** A minimal valid PDF whose pages are filled with one light colour each. */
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

/** Inked pixel count, centroid (fraction of the canvas) and a pixel hash. */
async function ink(page: Page, selector: string) {
  return page.evaluate((selector) => {
    const canvas = document.querySelector<HTMLCanvasElement>(selector);
    if (!canvas || !canvas.width) return { n: 0, x: -1, y: -1, hash: 0 };
    const { width, height } = canvas;
    const data = canvas
      .getContext("2d")!
      .getImageData(0, 0, width, height).data;
    let n = 0,
      x = 0,
      y = 0,
      hash = 0;
    for (let i = 0; i < data.length; i += 4) {
      hash = (Math.imul(hash, 31) + data[i + 3] * 7 + data[i]) | 0;
      if (data[i + 3] > 0) {
        const p = i / 4;
        x += p % width;
        y += Math.floor(p / width);
        n++;
      }
    }
    return n
      ? { n, x: x / n / width, y: y / n / height, hash }
      : { n: 0, x: -1, y: -1, hash };
  }, selector);
}

/**
 * The ink once it stops changing. A stroke arrives in batches, so on a slow machine an early read can catch it half
 * drawn; comparing with that partial image after Undo would fail although Undo is exact.
 */
async function settledInk(page: Page, selector: string) {
  let last = await ink(page, selector);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(150);
    const next = await ink(page, selector);
    if (next.n > 0 && next.hash === last.hash) return next;
    last = next;
  }
  throw new Error("The ink kept changing for 6 seconds.");
}

/** Drag across the phone's drawing pad with synthetic pointer events. */
async function draw(phone: Page, from: [number, number], to: [number, number]) {
  const box = (await phone.locator(".draw-surface").boundingBox())!;
  await phone.mouse.move(
    box.x + box.width * from[0],
    box.y + box.height * from[1],
  );
  await phone.mouse.down();
  await phone.mouse.move(
    box.x + box.width * to[0],
    box.y + box.height * to[1],
    {
      steps: 16,
    },
  );
  await phone.mouse.up();
}

async function seriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
}

const board = ".whiteboard .ink-layer";
const slideInk = ".slide-frame .ink-layer";

test("phone ink draws on the laptop whiteboard and slides, undoes exactly and saves as an image", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90_000);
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
      const sends: Record<string, number> = {};
      (window as typeof window & { __pbInkSends: typeof sends }).__pbInkSends =
        sends;
      const send = RTCDataChannel.prototype.send as (
        this: RTCDataChannel,
        data: unknown,
      ) => void;
      RTCDataChannel.prototype.send = function (
        this: RTCDataChannel,
        data: unknown,
      ) {
        if (typeof data === "string" && data.includes('"ink.points"'))
          sends[this.label] = (sends[this.label] ?? 0) + 1;
        send.call(this, data);
      } as RTCDataChannel["send"];
    });
    await phone.goto((await link.getAttribute("href"))!);
    await expect(laptop.getByText("Verification code")).toBeVisible({
      timeout: 15000,
    });

    // Opening Draw with no slides puts a whiteboard on the laptop.
    await phone.getByRole("button", { name: "Draw", exact: true }).click();
    await expect(
      laptop.getByRole("button", { name: "Close whiteboard" }),
    ).toBeVisible();
    await expect(
      phone.getByRole("img", { name: "Drawing pad for the whiteboard" }),
    ).toBeVisible();
    await expect(laptop.locator(board)).toHaveAttribute(
      "data-surface",
      "whiteboard",
    );

    await draw(phone, [0.15, 0.3], [0.45, 0.3]);
    await expect
      .poll(async () => (await ink(laptop, board)).n)
      .toBeGreaterThan(50);
    const first = await settledInk(laptop, board);
    expect(first.x).toBeGreaterThan(0.2);
    expect(first.x).toBeLessThan(0.4);
    expect(first.y).toBeGreaterThan(0.22);
    expect(first.y).toBeLessThan(0.38);

    // A second, bold red stroke, then Undo brings back the exact first image.
    await phone.getByRole("radio", { name: "Red" }).check({ force: true });
    await phone.getByText("Bold", { exact: true }).click();
    await draw(phone, [0.6, 0.7], [0.85, 0.75]);
    await expect
      .poll(async () => (await ink(laptop, board)).n)
      .toBeGreaterThan(first.n + 50);
    await phone.getByRole("button", { name: "Undo" }).click();
    await expect
      .poll(async () => (await ink(laptop, board)).hash)
      .toBe(first.hash);
    expect((await ink(laptop, board)).n).toBe(first.n);

    const download = laptop.waitForEvent("download");
    await laptop.getByRole("button", { name: "Save as image" }).click();
    const saved = await download;
    expect(saved.suggestedFilename()).toBe("whiteboard.png");
    const bytes = await readFile((await saved.path())!);
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");

    expect(await seriousViolations(phone)).toEqual([]);
    expect(await seriousViolations(laptop)).toEqual([]);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await laptop.screenshot({
        path: join(
          process.env.PLAYWRIGHT_EVIDENCE_DIR,
          "T35-laptop-whiteboard.png",
        ),
      });
      await phone.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T35-phone-draw.png"),
      });
    }

    // Slides: ink lands on the current slide and stays with it.
    await laptop.getByRole("button", { name: "Close whiteboard" }).click();
    await laptop.getByLabel("PDF to present").setInputFiles({
      name: "deck.pdf",
      mimeType: "application/pdf",
      buffer: colourPdf([
        [1, 0.95, 0.85],
        [0.85, 0.95, 1],
      ]),
    });
    const counter = laptop
      .locator(".presenter-heading")
      .getByText(/Slide \d of 2/);
    await expect(counter).toHaveText("Slide 1 of 2", { timeout: 15000 });
    await expect(
      phone.getByRole("img", { name: "Drawing pad for slide 1" }),
    ).toBeVisible();
    await draw(phone, [0.3, 0.5], [0.7, 0.5]);
    await expect
      .poll(async () => (await ink(laptop, slideInk)).n)
      .toBeGreaterThan(50);
    const onSlide = await settledInk(laptop, slideInk);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await laptop.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T35-laptop-slide.png"),
      });
      await phone.screenshot({
        path: join(process.env.PLAYWRIGHT_EVIDENCE_DIR, "T35-phone-slide.png"),
      });
    }

    await phone.getByRole("button", { name: "Present", exact: true }).click();
    await phone.getByRole("button", { name: "Next" }).click();
    await expect(counter).toHaveText("Slide 2 of 2");
    await expect.poll(async () => (await ink(laptop, slideInk)).n).toBe(0);
    await phone.getByRole("button", { name: "Previous" }).click();
    await expect(counter).toHaveText("Slide 1 of 2");
    await expect
      .poll(async () => (await ink(laptop, slideInk)).hash)
      .toBe(onSlide.hash);

    // The phone keeps its own copy of the slide's ink, so Undo stays in step.
    await phone.getByRole("button", { name: "Draw", exact: true }).click();
    await expect(phone.getByRole("button", { name: "Undo" })).toBeEnabled();
    await phone.getByRole("button", { name: "Clear" }).click();
    await expect.poll(async () => (await ink(laptop, slideInk)).n).toBe(0);
    await expect(phone.getByRole("button", { name: "Undo" })).toBeDisabled();

    const sends = await phone.evaluate(
      () =>
        (window as typeof window & { __pbInkSends: Record<string, number> })
          .__pbInkSends,
    );
    expect(Object.keys(sends)).toEqual(["control"]);
    expect(await seriousViolations(phone)).toEqual([]);
    expect(await seriousViolations(laptop)).toEqual([]);
  } finally {
    await context.close();
  }
});
