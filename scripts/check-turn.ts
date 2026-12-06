import { chromium, expect } from "@playwright/test";
import type { Browser } from "@playwright/test";

const site = "https://phonebridge.dpdns.org";
const worker = "https://phonebridge-signal.rajaksuman670.workers.dev/ice";

async function pair(browser: Browser, relay: boolean) {
  const laptop = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  let step = "opening the site";
  const responses: number[] = [];
  try {
    for (const page of [laptop, phone]) {
      page.on("response", (response) => {
        if (response.url() === worker) responses.push(response.status());
      });
      if (relay)
        await page.addInitScript(() => {
          // Only these two test contexts restrict ICE. No production test hooks.
          window.RTCPeerConnection = class extends RTCPeerConnection {
            constructor(config?: RTCConfiguration) {
              super({ ...config, iceTransportPolicy: "relay" });
            }
          };
        });
    }
    await laptop.goto(site);
    step = "waiting for the pairing link";
    const link = laptop.getByRole("link", { name: "Open pairing link" });
    await link.waitFor({ timeout: 20000 });
    const url = new URL((await link.getAttribute("href"))!, site);
    if (url.origin !== site || !url.pathname.startsWith("/p/")) throw Error();
    step = "connecting both peers";
    await phone.goto(url.href, { waitUntil: "commit" });
    await Promise.all(
      [phone, laptop].map((page) =>
        page
          .getByRole("button", { name: /^Connected/ })
          .waitFor({ timeout: 35000 }),
      ),
    );
    step = "comparing verification codes";
    if (!(await laptop.getByLabel("Verification code").count()))
      await laptop.locator(".device-menu .popover-trigger").click();
    const digits = await phone.getByLabel("Verification code").innerText();
    if (
      !/^\d{4}$/.test(digits) ||
      digits !== (await laptop.getByLabel("Verification code").innerText())
    )
      throw Error();
    step = "checking selected paths and open channels";
    const paths = await Promise.all(
      [laptop, phone].map(async (page) => {
        await page.getByRole("button", { name: /^Connected/ }).click();
        const drawer = page.getByRole("dialog", { name: "Advanced" });
        await expect(drawer.getByText("open", { exact: true })).toHaveCount(3);
        const path = drawer.locator(".connection-readings dd").first();
        await expect(path).toHaveText(
          relay ? /^TURN relay$/ : /^(same Wi-Fi|through NAT|TURN relay)$/,
          { timeout: 12000 },
        );
        return path.innerText();
      }),
    );
    if (responses.length < 2 || responses.some((status) => status !== 200))
      throw Error();
    console.info(
      JSON.stringify({
        relayOnly: relay,
        paths,
        matchingCodes: true,
        openChannelsPerDevice: 3,
        iceStatuses: responses,
      }),
    );
  } catch {
    // Playwright errors may include a private pairing URL. Emit only the step.
    console.error(
      JSON.stringify({
        relayOnly: relay,
        failedAt: step,
        iceStatuses: responses,
      }),
    );
    process.exitCode = 1;
  } finally {
    await Promise.all([laptop.close(), phone.close()]);
  }
}

const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
try {
  await pair(browser, false);
  await pair(browser, true);
} finally {
  await browser.close();
}
