import { expect, test } from "@playwright/test";
// The default animated fake camera needs enough bitrate for a cap to bind;
// the static page fixture encodes in a few kbit/s.
test.use({
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
    ],
  },
});

test("adaptive quality lowers the live camera resolution on a poor network and recovers", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(360_000);
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15000 });
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await phone.newPage();
    await page.goto((await link.getAttribute("href"))!);
    await page.getByRole("button", { name: "Live", exact: true }).click();
    await page.getByRole("button", { name: "Share live camera" }).click();
    const receivedWidth = () =>
      laptop.evaluate(
        () =>
          document.querySelector<HTMLVideoElement>(".live-page video")
            ?.videoWidth ?? 0,
      );
    await expect.poll(receivedWidth, { timeout: 35000 }).toBeGreaterThan(0);
    // CDP network emulation does not reach WebRTC between two pages of one
    // browser, so a dev-only hook caps the encoder and Chrome reports a real
    // bandwidth limitation through getStats().
    type TestWindow = typeof window & {
      __pbTestCamera: {
        capBitrate(bps: number | null): Promise<void>;
        limitation(): Promise<string>;
      };
    };
    const cap = (bps: number | null) =>
      page.evaluate(
        (value) => (window as TestWindow).__pbTestCamera.capBitrate(value),
        bps,
      );
    const limitation = () =>
      page.evaluate(() => (window as TestWindow).__pbTestCamera.limitation());
    // Wait out the start-up ramp, during which Chrome itself reports a limit.
    await expect.poll(limitation, { timeout: 45000 }).toBe("none");
    // A brief limit right after the ramp may already step quality down once;
    // let it recover so the baseline is full quality.
    const weak = page.getByText("Lower quality while the connection is weak");
    await expect(weak).toBeHidden({ timeout: 60000 });
    await laptop.waitForTimeout(2000);
    const fullWidth = await receivedWidth();
    await cap(100_000);
    await expect(weak).toBeVisible({ timeout: 30000 });
    await expect
      .poll(receivedWidth, { timeout: 30000 })
      .toBeLessThan(fullWidth);
    await expect(laptop.locator(".live-page video")).toHaveJSProperty(
      "paused",
      false,
    );

    await cap(null);
    // Two 10 s recovery steps take about 25 s alone, but bandwidth estimation
    // climbs much more slowly while the 100 MB file test shares the machine.
    await expect(weak).toBeHidden({ timeout: 150_000 });
    await expect
      .poll(receivedWidth, { timeout: 90_000 })
      .toBeGreaterThanOrEqual(fullWidth);
  } finally {
    await phone.close();
  }
});
