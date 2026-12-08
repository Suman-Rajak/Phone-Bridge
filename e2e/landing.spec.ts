import { settleEntrance } from "./settle-entrance";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const evidence = process.env.PLAYWRIGHT_EVIDENCE_DIR;

async function seriousViolations(page: Page) {
  await settleEntrance(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
}

async function capture(page: Page, name: string, fullPage = false) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await page.screenshot({
    path: join(evidence, `${name}.png`),
    fullPage,
    mask: [
      page.getByRole("img", { name: "Pairing QR code" }),
      page.getByText(/^\d{4}$/),
    ],
    maskColor: "#465375",
  });
}

test("landing page offers the guided demo, its sample files and icons", async ({
  page,
  request,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Connect your phone" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Pairing QR code" })).toBeVisible({
    timeout: 15_000,
  });
  await settleEntrance(page);
  await capture(page, "T32-home");
  // The home page fits one laptop screen: no long scrolling page.
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight),
  ).toBeLessThanOrEqual(900);
  await expect(
    page.getByRole("region", { name: "How it works" }).getByRole("listitem"),
  ).toHaveCount(3);
  const site = page.getByRole("navigation", { name: "Site" });
  await site.getByRole("button", { name: "Try the demo" }).click();
  const tour = page.getByRole("dialog", { name: "Try it in 60 seconds" });
  await expect(tour.getByRole("listitem")).toHaveCount(4);
  for (const name of [
    "Scan a page",
    "Show on screen",
    "Present slides",
    "Send some text",
  ])
    await expect(tour.getByText(name, { exact: true })).toBeVisible();

  // Both sample files are real PDFs served with the site.
  for (const name of [/Sample slides/, /Printable page/]) {
    const link = tour.getByRole("link", { name });
    await expect(link).toHaveAttribute("download", "");
    const response = await request.get((await link.getAttribute("href"))!);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  }
  expect(await seriousViolations(page)).toEqual([]);
  await capture(page, "T26-demo-dialog");
  await tour
    .getByRole("button", { name: "Close Try it in 60 seconds" })
    .click();
  await expect(tour).toBeHidden();
  await expect(
    site.getByRole("link", { name: "Browser check" }),
  ).toHaveAttribute("href", "/diagnostics");

  // Icons, manifest and social preview are linked and served.
  const head = await page.evaluate(() => ({
    description: document
      .querySelector('meta[name="description"]')
      ?.getAttribute("content"),
    links: [...document.querySelectorAll<HTMLLinkElement>("link[href]")].map(
      (link) => link.getAttribute("href")!,
    ),
    image: document
      .querySelector('meta[property="og:image"]')
      ?.getAttribute("content"),
  }));
  expect(head.description?.length).toBeGreaterThan(50);
  // og:image is absolute for link previews; check the same file locally.
  for (const path of [...head.links, new URL(head.image!).pathname]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
  }
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  for (const { src } of manifest.icons as { src: string }[])
    expect((await request.get(src)).ok(), src).toBe(true);

  expect(await seriousViolations(page)).toEqual([]);
  await capture(page, "T26-landing-laptop-light", true);
  await page.emulateMedia({ colorScheme: "dark" });
  // Audit a page opened in dark mode after its actual theme has been applied.
  await page.reload();
  await expect(page.getByRole("img", { name: "Pairing QR code" })).toBeVisible({
    timeout: 15_000,
  });
  expect(await seriousViolations(page)).toEqual([]);
  await capture(page, "T26-landing-laptop-dark", true);

  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, "T26-landing-phone-dark", true);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  expect(await seriousViolations(page)).toEqual([]);
});

test("every route passes axe in light and dark themes", async ({ browser }) => {
  test.setTimeout(60_000);
  const routes = [
    { path: "/diagnostics", heading: "Browser diagnostics" },
    // A phone link to a room that no longer exists shows its error state.
    { path: "/p/expired-room#fp=00", heading: "Pairing link expired" },
  ];
  for (const colorScheme of ["light", "dark"] as const)
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({ colorScheme, viewport });
      try {
        const page = await context.newPage();
        for (const { path, heading } of routes) {
          await page.goto(path);
          await expect(
            page.getByRole("heading", { level: 1, name: heading }),
          ).toBeVisible();
          // Let the phone route settle into its final (error) state first.
          if (path.startsWith("/p/"))
            await expect(page.getByRole("alert")).toBeVisible({
              timeout: 15_000,
            });
          if (path.startsWith("/p/") && viewport.width < 768)
            await capture(page, `T26-phone-expired-${colorScheme}`);
          expect(
            await seriousViolations(page),
            `${path} ${colorScheme}`,
          ).toEqual([]);
        }
      } finally {
        await context.close();
      }
    }
});

test("the demo checklist ticks itself off and opens the sample slides", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90_000);
  await laptop.setViewportSize({ width: 1440, height: 900 });
  await laptop.emulateMedia({ colorScheme: "light" });
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15_000 });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  try {
    const phone = await context.newPage();
    await phone.goto((await link.getAttribute("href"))!);
    // The checklist lives in a header menu that shows progress at a glance.
    const demoMenu = laptop.getByRole("button", { name: /^Quick demo/ });
    await expect(demoMenu).toContainText("1/5", { timeout: 15_000 });
    await demoMenu.click();
    const checklist = laptop.locator(".demo-checklist");
    await expect(checklist.getByText("1 of 5 done")).toBeVisible();
    await expect(checklist.locator('[aria-current="step"]')).toContainText(
      "Scan a page",
    );
    await expect(
      checklist.getByRole("link", { name: "Print a sample page to scan" }),
    ).toBeVisible();
    await capture(laptop, "T26-checklist-laptop");

    await checklist.getByRole("button", { name: "Open sample slides" }).click();
    const counter = laptop
      .locator(".presenter-heading")
      .getByText(/Slide \d of 5/);
    await expect(counter).toHaveText("Slide 1 of 5", { timeout: 15_000 });
    await expect(demoMenu).toContainText("2/5");
    await phone.getByRole("button", { name: "Present", exact: true }).click();
    await phone.getByRole("button", { name: "Next" }).click();
    await expect(counter).toHaveText("Slide 2 of 5");
    await capture(laptop, "T26-sample-slides-laptop");

    await phone.getByRole("button", { name: "Clipboard", exact: true }).click();
    await phone.getByLabel("Text to send").fill("Hello from the demo");
    await phone.getByRole("button", { name: "Send", exact: true }).click();
    await expect(demoMenu).toContainText("3/5");
    expect(await seriousViolations(laptop)).toEqual([]);

    // Pair a new phone: the laptop shows a fresh code, and the old phone
    // learns its link has expired (T37 ends the room on purpose).
    await laptop.locator(".device-menu .popover-trigger").click();
    await laptop.getByRole("button", { name: "Pair a new phone" }).click();
    await expect(
      laptop.getByRole("link", { name: "Open pairing link" }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(phone.getByRole("alert")).toContainText(
      "Pairing link expired",
    );
    await expect(
      phone.getByRole("button", { name: "Try this link again" }),
    ).toBeVisible();
    await expect(phone.getByRole("group", { name: "Phone tools" })).toHaveCount(
      0,
    );
    expect(await seriousViolations(phone)).toEqual([]);
    await capture(phone, "T29-phone-disconnected");
    await capture(laptop, "T29-pair-new-laptop");

    await demoMenu.click();
    await expect(checklist.getByText("3 of 5 done")).toBeVisible();
    await checklist.getByRole("button", { name: "Hide demo" }).click();
    await expect(checklist).toHaveCount(0);
    await expect(demoMenu).toHaveCount(0);
    expect(
      await laptop.evaluate(() =>
        localStorage.getItem("phonebridge.demo-guide"),
      ),
    ).toBe("hidden");
  } finally {
    await context.close();
  }
});

test("landing page loads fast and without layout shift on a throttled phone", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  // Lighthouse itself is run by hand in Chrome DevTools (see
  // docs/test/results/lighthouse.md). This lab check approximates its mobile
  // profile on the production build so regressions show up in CI.
  const preview = "http://127.0.0.1:4174/";
  const context = await browser.newContext({
    viewport: { width: 412, height: 823 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      const vitals = { lcp: 0, cls: 0, tbt: 0 };
      (window as typeof window & { __vitals: typeof vitals }).__vitals = vitals;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) vitals.lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[])
          if (!entry.hadRecentInput) vitals.cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          vitals.tbt += Math.max(0, entry.duration - 50);
      }).observe({ type: "longtask", buffered: true });
    });
    await page.goto(preview);
    await expect(
      page.getByRole("img", { name: "Pairing QR code" }),
    ).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    const result = await page.evaluate(() => {
      const { lcp, cls, tbt } = (
        window as typeof window & {
          __vitals: { lcp: number; cls: number; tbt: number };
        }
      ).__vitals;
      const [navigation] = performance.getEntriesByType(
        "navigation",
      ) as PerformanceNavigationTiming[];
      const paint = performance
        .getEntriesByType("paint")
        .find((entry) => entry.name === "first-contentful-paint");
      const bytes = performance
        .getEntriesByType("resource")
        .reduce(
          (sum, entry) =>
            sum + (entry as PerformanceResourceTiming).transferSize,
          navigation.transferSize,
        );
      return {
        fcpMs: Math.round(paint?.startTime ?? 0),
        lcpMs: Math.round(lcp),
        cls: Number(cls.toFixed(3)),
        tbtMs: Math.round(tbt),
        transferKB: Math.round(bytes / 1024),
      };
    });
    await test.info().attach("Landing vitals", {
      body: JSON.stringify(result),
      contentType: "application/json",
    });
    if (evidence) {
      await mkdir(evidence, { recursive: true });
      await writeFile(
        join(evidence, "landing-vitals.json"),
        JSON.stringify(result, null, 2),
      );
    }
    // Layout shift is deterministic; timings are recorded, with loose guards
    // so a busy CI machine does not fail the suite.
    expect(result.cls).toBeLessThan(0.1);
    expect(result.lcpMs).toBeLessThan(10_000);
  } finally {
    await context.close();
  }
});

test("the theme switch flips light and dark and remembers the choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await expect.poll(background).toBe("rgb(244, 247, 255)");

  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(background).toBe("rgb(4, 8, 20)");
  expect(await seriousViolations(page)).toEqual([]);

  // The choice survives a reload and beats the device setting.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(background).toBe("rgb(4, 8, 20)");

  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect.poll(background).toBe("rgb(244, 247, 255)");
  expect(await seriousViolations(page)).toEqual([]);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
