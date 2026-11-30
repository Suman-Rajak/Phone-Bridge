// Builds the files the landing page serves: the sample slides and printable
// page (pdf-lib) and the favicon, app icons and social preview (rendered with
// Playwright's Chromium). Output is committed so the site needs no build step
// for them; rerun this after changing the brand colours or copy.
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

const out = resolve(import.meta.dirname, "../apps/web/public");

// Light-theme tokens from docs/design/ui.md.
const ink = rgb(0x15 / 255, 0x28 / 255, 0x22 / 255);
const muted = rgb(0x4d / 255, 0x62 / 255, 0x59 / 255);
const line = rgb(0xd5 / 255, 0xe0 / 255, 0xda / 255);
const accent = rgb(0x12 / 255, 0x63 / 255, 0x4d / 255);
const accentSoft = rgb(0xde / 255, 0xf0 / 255, 0xe7 / 255);
const white = rgb(1, 1, 1);
const laser = rgb(1, 0x2d / 255, 0x2d / 255);

/** Split text into lines that fit `width` at `size`. */
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && current) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  return lines;
}

async function samplePage() {
  const pdf = await PDFDocument.create();
  pdf.setTitle("PhoneBridge sample page");
  pdf.setCreator("PhoneBridge");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([595.28, 841.89]); // A4
  const left = 64;
  const width = 595.28 - left * 2;
  let y = 841.89 - 80;

  page.drawText("Community garden: spring plan", {
    x: left,
    y,
    size: 24,
    font: bold,
    color: ink,
  });
  y -= 22;
  page.drawText("Prepared for the March volunteer meeting", {
    x: left,
    y,
    size: 11,
    font: regular,
    color: muted,
  });
  y -= 18;
  page.drawLine({
    start: { x: left, y },
    end: { x: left + width, y },
    thickness: 1,
    color: line,
  });
  y -= 30;

  const paragraphs = [
    "This season we will open twelve new raised beds along the south fence, where the ground drains well and gets sun from mid-morning. Each bed is shared by two households, and the tool shed stays unlocked on weekend mornings.",
    "Watering moves to a rota. Sign up for one evening a week; the sheet hangs inside the shed door. During dry spells, water at the base of each plant rather than over the leaves.",
  ];
  for (const text of paragraphs) {
    for (const row of wrap(text, regular, 12, width)) {
      page.drawText(row, { x: left, y, size: 12, font: regular, color: ink });
      y -= 18;
    }
    y -= 12;
  }

  page.drawText("Planting schedule", {
    x: left,
    y,
    size: 15,
    font: bold,
    color: ink,
  });
  y -= 24;
  const rows = [
    ["Crop", "Sow", "Harvest", "Beds"],
    ["Peas", "Early March", "Late May", "2"],
    ["Lettuce", "Mid March", "May onward", "3"],
    ["Carrots", "Early April", "July", "2"],
    ["Beans", "Early May", "August", "3"],
    ["Squash", "Late May", "September", "2"],
  ];
  const columns = [0, 150, 290, 410];
  rows.forEach((row, index) => {
    if (index === 0)
      page.drawRectangle({
        x: left - 8,
        y: y - 7,
        width: width + 16,
        height: 24,
        color: accentSoft,
      });
    row.forEach((cell, column) =>
      page.drawText(cell, {
        x: left + columns[column],
        y,
        size: 12,
        font: index === 0 ? bold : regular,
        color: ink,
      }),
    );
    y -= 24;
    page.drawLine({
      start: { x: left - 8, y: y + 17 },
      end: { x: left + width + 8, y: y + 17 },
      thickness: 0.5,
      color: line,
    });
  });
  y -= 20;

  page.drawText("Volunteer hours by month", {
    x: left,
    y,
    size: 15,
    font: bold,
    color: ink,
  });
  y -= 20;
  const hours = [
    ["Jan", 18],
    ["Feb", 26],
    ["Mar", 41],
    ["Apr", 55],
    ["May", 62],
    ["Jun", 48],
  ] as const;
  const chartHeight = 130;
  const barWidth = 44;
  const gap = (width - barWidth * hours.length) / (hours.length - 1);
  const base = y - chartHeight;
  hours.forEach(([month, value], index) => {
    const x = left + index * (barWidth + gap);
    const height = (value / 70) * chartHeight;
    page.drawRectangle({ x, y: base, width: barWidth, height, color: accent });
    page.drawText(String(value), {
      x: x + barWidth / 2 - bold.widthOfTextAtSize(String(value), 10) / 2,
      y: base + height + 5,
      size: 10,
      font: bold,
      color: ink,
    });
    page.drawText(month, {
      x: x + barWidth / 2 - regular.widthOfTextAtSize(month, 10) / 2,
      y: base - 16,
      size: 10,
      font: regular,
      color: muted,
    });
  });
  page.drawLine({
    start: { x: left, y: base },
    end: { x: left + width, y: base },
    thickness: 1,
    color: muted,
  });

  page.drawText(
    "PhoneBridge sample page. Lay it on a dark table and scan it with your phone.",
    { x: left, y: 48, size: 9, font: regular, color: muted },
  );
  return pdf.save();
}

async function sampleSlides() {
  const pdf = await PDFDocument.create();
  pdf.setTitle("PhoneBridge sample slides");
  pdf.setCreator("PhoneBridge");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const [w, h] = [960, 540];
  const left = 80;

  function slide(number: number, title: string, body: string[], dark = false) {
    const page = pdf.addPage([w, h]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: w,
      height: h,
      color: dark ? accent : white,
    });
    const color = dark ? white : ink;
    let y = h - 150;
    for (const row of wrap(title, bold, 52, w - left * 2)) {
      page.drawText(row, { x: left, y, size: 52, font: bold, color });
      y -= 62;
    }
    y -= 14;
    for (const text of body) {
      for (const row of wrap(text, regular, 24, w - left * 2)) {
        page.drawText(row, {
          x: left,
          y,
          size: 24,
          font: regular,
          color: dark ? accentSoft : muted,
        });
        y -= 34;
      }
      y -= 10;
    }
    page.drawText(`${number} / 5`, {
      x: w - left - regular.widthOfTextAtSize(`${number} / 5`, 14),
      y: 36,
      size: 14,
      font: regular,
      color: dark ? accentSoft : muted,
    });
    return page;
  }

  slide(
    1,
    "PhoneBridge",
    [
      "Your phone is the clicker for this deck.",
      "Tap Next on your phone to begin.",
    ],
    true,
  );
  slide(2, "Change slides from your phone", [
    "Tap the large Next and Previous buttons in Present.",
    "The arrow keys on this laptop work too.",
  ]);
  const pointer = slide(3, "Point with the laser", [
    "Hold the laser button on your phone and aim it at the screen.",
    "Try to land the red dot on each target.",
  ]);
  for (const [x, y] of [
    [w - 260, 150],
    [w - 140, 150],
    [w - 200, 70],
  ]) {
    pointer.drawCircle({
      x,
      y,
      size: 28,
      borderColor: laser,
      borderWidth: 3,
    });
    pointer.drawCircle({ x, y, size: 6, color: laser });
  }
  slide(4, "Scan, show and share", [
    "Scan pages into a PDF on this laptop.",
    "Show a page live as a document camera.",
    "Send text and images between your devices.",
  ]);
  slide(
    5,
    "That’s the demo",
    [
      "Everything ran directly between your phone and this laptop.",
      "Nothing was uploaded or stored.",
    ],
    true,
  );
  return pdf.save();
}

// Link mark from Lucide (ISC licence, https://lucide.dev/license), matching the
// header brand mark drawn by lucide-react.
const linkPaths =
  '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>';

/** The brand mark: a rounded accent square with the link glyph. */
function markSvg(
  size: number,
  { padding = 0, radius = 0.22, glyphScale = 0.56 } = {},
) {
  const inner = size - padding * 2;
  const glyph = inner * glyphScale;
  const offset = padding + (inner - glyph) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect x="${padding}" y="${padding}" width="${inner}" height="${inner}" rx="${inner * radius}" fill="#12634d"/><g transform="translate(${offset} ${offset}) scale(${glyph / 24})" fill="none" stroke="#ffffff" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${linkPaths}</g></svg>`;
}

/**
 * A code-like pattern for the social image. It is decorative, not scannable:
 * the real pairing code is different for every session.
 */
function decorativeCode(size: number) {
  const n = 21;
  const cell = size / n;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const finder = (x: number, y: number) =>
    [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ].find(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const rects: string[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const corner = finder(x, y);
      let on: boolean;
      if (corner) {
        const dx = x - corner[0];
        const dy = y - corner[1];
        const ring = Math.min(dx, dy, 6 - dx, 6 - dy);
        on = ring !== 1;
      } else if (
        finder(x - 1, y) ||
        finder(x + 1, y) ||
        finder(x, y - 1) ||
        finder(x, y + 1)
      ) {
        on = false;
      } else on = random() < 0.48;
      if (on)
        rects.push(
          `<rect x="${x * cell}" y="${y * cell}" width="${cell + 0.3}" height="${cell + 0.3}"/>`,
        );
    }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="#152822" shape-rendering="crispEdges">${rects.join("")}</svg>`;
}

const socialHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; font-family: "Segoe UI", system-ui, sans-serif; background: #f4f7f6; color: #152822; display: grid; grid-template-columns: 1fr 380px; align-items: center; gap: 56px; padding: 0 88px; }
  .brand { display: flex; align-items: center; gap: 18px; font-size: 34px; font-weight: 700; letter-spacing: -0.02em; }
  h1 { margin-top: 40px; font-size: 64px; line-height: 1.02; letter-spacing: -0.035em; font-weight: 650; }
  p { margin-top: 26px; font-size: 27px; line-height: 1.4; color: #4d6259; }
  .card { background: #fff; border: 2px solid #d5e0da; border-radius: 36px; padding: 40px; display: grid; justify-items: center; gap: 24px; box-shadow: 0 24px 60px #17352b14; }
  .live { font-size: 22px; color: #4d6259; display: flex; align-items: center; gap: 10px; }
  .live::before { content: ""; width: 14px; height: 14px; border-radius: 50%; background: #12634d; }
</style></head><body>
  <div>
    <div class="brand">${markSvg(64)}PhoneBridge</div>
    <h1>Your phone, your laptop’s new tools.</h1>
    <p>Scanner, document camera, clicker and clipboard. One scan, no app.</p>
  </div>
  <div class="card">${decorativeCode(240)}<div class="live">Waiting for your phone</div></div>
</body></html>`;

async function icons() {
  await writeFile(join(out, "favicon.svg"), markSvg(64) + "\n");
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  try {
    const page = await browser.newPage();
    async function render(name: string, html: string, w: number, h = w) {
      await page.setViewportSize({ width: w, height: h });
      await page.setContent(html);
      await page.screenshot({ path: join(out, name), omitBackground: true });
    }
    const bare = (svg: string) =>
      `<!doctype html><style>*{margin:0}svg{display:block}</style>${svg}`;
    // Apple adds its own rounding, so the touch icon is a full square.
    await render(
      "apple-touch-icon.png",
      bare(markSvg(180, { radius: 0 })),
      180,
    );
    await render("icon-192.png", bare(markSvg(192)), 192);
    await render("icon-512.png", bare(markSvg(512)), 512);
    // Maskable icons keep the glyph inside the central safe zone.
    await render(
      "icon-maskable-512.png",
      bare(markSvg(512, { radius: 0, glyphScale: 0.45 })),
      512,
    );
    await render("social-preview.png", socialHtml, 1200, 630);
  } finally {
    await browser.close();
  }
}

await mkdir(join(out, "demo"), { recursive: true });
await writeFile(
  join(out, "demo/phonebridge-sample-page.pdf"),
  await samplePage(),
);
await writeFile(
  join(out, "demo/phonebridge-sample-slides.pdf"),
  await sampleSlides(),
);
await icons();
console.log(`Wrote demo files and icons to ${out}`);
