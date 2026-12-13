import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";

const root = "docs/evidence/screenshots";
const stage = mkdtempSync(join(tmpdir(), "phonebridge-captures-"));
const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const app = [
  ["pairing", "pairing", "Pairing with an expired local QR code"],
  ["doctor", "doctor", "Connection details and channel state"],
  ["t08-scan-detect", "overlay", "Phone detecting the synthetic page"],
  ["t10-laptop-tray", "tray", "Page tray and editing tools"],
  ["t11-laptop-pdf", "pdf", "PDF export and final size"],
  ["T32-laptop-light", "show", "Show on screen"],
  ["T19-laptop", "laser", "Slide with a sensor-driven laser"],
  ["T34-phone", "speaker", "Phone speaker view"],
  ["t14-laptop-clipboard", "clipboard", "Received text and copy controls"],
  ["t13-laptop-files", "files", "Verified file transfers"],
  ["T02-diagnostics-laptop", "diagnostics", "Browser capability checks"],
  ["T27-laptop", "codex", "Built with Codex"],
  ["T35-laptop-whiteboard", "ink", "Drawing on the whiteboard"],
  ["T36-laptop-place", "sign", "Placing a signature on a page"],
  ["results-laptop", "results-laptop", "Results on a laptop"],
  ["results-phone", "results-phone", "Results on a phone"],
];
const github = [
  ["commits", "commits/main/", "Commit history"],
  ["pulls", "pulls?q=is%3Apr", "Pull requests"],
  ["actions", "actions", "GitHub Actions runs"],
  ["nightly", "actions/workflows/nightly.yml", "Nightly measurement history"],
  ["readme", "blob/main/README.md", "Repository README"],
  [
    "review-18",
    "pull/18#issuecomment-7463060640",
    "Security review request on PR #18",
  ],
  [
    "review-31",
    "pull/31#issuecomment-7651944198",
    "Pairing review request on PR #31",
  ],
  [
    "review-38",
    "pull/38#issuecomment-7658708583",
    "Results review request on PR #38",
  ],
];

async function captureGitHub() {
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    for (const [name, path] of github) {
      const response = await page.goto(
        "https://github.com/Suman-Rajak/Phone-Bridge/" + path,
        { waitUntil: "domcontentloaded", timeout: 60000 },
      );
      if (!response?.ok())
        throw new Error(
          "GitHub page unavailable: " + path + " (" + response?.status() + ")",
        );
      const hash = new URL(page.url()).hash;
      if (hash || name === "readme") {
        const target = page.locator(hash || "article.markdown-body").first();
        await target.waitFor({ state: "visible", timeout: 20000 });
        if (
          hash.startsWith("#issuecomment") &&
          !(await target.innerText()).includes("@codex review")
        )
          throw new Error("Missing review request at " + path);
        await target.evaluate((node) =>
          node.scrollIntoView({
            block: node.tagName === "ARTICLE" ? "start" : "center",
            behavior: "instant",
          }),
        );
        if (name === "readme")
          await page.evaluate(() => window.scrollBy(0, -120));
      } else {
        await page.locator("main").first().waitFor();
      }
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: join(stage, name + ".png"),
        animations: "disabled",
      });
      console.info("Captured", name);
    }
  } finally {
    await browser.close();
  }
}

function captureApp() {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  execFileSync(
    process.execPath,
    [
      cli,
      "test",
      "--workers=1",
      "--grep",
      "pairing opens all three|scan-detect locks|tray reorders|pdf export downloads|show-on-screen replaces|presenter changes|presenter opens|clipboard round-trips|files transfer 100 MB|diagnostics reports|evidence snapshot|phone ink draws|a signature drawn|results and measurement",
    ],
    {
      stdio: "inherit",
      env: { ...process.env, PLAYWRIGHT_EVIDENCE_DIR: stage },
    },
  );
}

const images = [
  ...app.map(([from, name, caption]) => ({
    from,
    path: "app/" + name + ".png",
    caption,
  })),
  ...github.map(([name, , caption]) => ({
    from: name,
    path: "github/" + name + ".png",
    caption,
  })),
];

function publish() {
  const indexPath = join(root, "README.md");
  const previous = readFileSync(indexPath, "utf8").replaceAll("\r\n", "\n");
  const oldEntries = previous
    .split("\n")
    .filter(
      (line) => !images.some(({ path }) => line.includes("](" + path + ")")),
    );
  const marker = oldEntries.findIndex((line) => line.startsWith("| ---"));
  if (marker < 0) throw new Error("Screenshot index table missing");
  const rows = images.map(
    ({ path, caption }) => "| [" + caption + "](" + path + ") | " + date + " |",
  );
  oldEntries.splice(marker + 1, 0, ...rows);
  const index = oldEntries.join("\n");
  for (const file of readdirSync(root, { recursive: true, encoding: "utf8" })) {
    const path = file.replaceAll("\\", "/");
    if (
      /\.(png|jpe?g|gif|webp)$/i.test(path) &&
      !index.includes("](" + path + ")")
    )
      throw new Error("Missing caption for " + path);
  }
  for (const { from } of images) {
    if (!existsSync(join(stage, from + ".png")))
      throw new Error("Missing capture: " + from);
  }
  for (const dir of ["app", "github"])
    mkdirSync(join(root, dir), { recursive: true });
  for (const { from, path } of images)
    copyFileSync(join(stage, from + ".png"), join(root, path));
  writeFileSync(indexPath, index);
  const prettier = createRequire(import.meta.url).resolve(
    "prettier/bin/prettier.cjs",
  );
  execFileSync(process.execPath, [prettier, "--write", indexPath]);
  console.info(
    "Indexed",
    images.length,
    "fresh captures in",
    relative(process.cwd(), indexPath),
  );
}

await captureGitHub();
captureApp();
publish();
