import { test, expect } from "@playwright/test";

test("the local ICE endpoint restricts origins and never caches credentials", async ({
  request,
  baseURL,
}) => {
  const endpoint = "http://127.0.0.1:8788/ice";
  for (const headers of [{}, { Origin: "https://untrusted.example" }] as Record<
    string,
    string
  >[]) {
    const response = await request.get(endpoint, { headers });
    expect(response.status()).toBe(403);
    expect(response.headers()["access-control-allow-origin"]).toBeUndefined();
  }
  const origin = new URL(baseURL!).origin;
  const allowed = await request.get(endpoint, { headers: { Origin: origin } });
  expect(allowed.status()).toBe(200);
  expect(allowed.headers()["cache-control"]).toBe("no-store");
  expect(allowed.headers()["access-control-allow-origin"]).toBe(origin);
  expect(await allowed.json()).toEqual({
    iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }],
  });
});

test("a rate-limited host and malformed phone ICE response still pair directly", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(45000);
  let requests = 0;
  await laptop.route("**/ice", (route) => {
    requests++;
    return route.fulfill({
      status: 429,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: "",
    });
  });
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  await expect(link).toBeVisible({ timeout: 15000 });
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  try {
    await phone.addInitScript(() => {
      window.WebSocket = class extends WebSocket {
        constructor(url: string | URL, protocols?: string | string[]) {
          super(url, protocols);
          if (new URL(this.url).pathname.startsWith("/rooms/"))
            window.addEventListener("drop-signaling", () => this.close(), {
              once: true,
            });
        }
      };
    });
    const signaling = phone.waitForEvent("websocket", (socket) =>
      new URL(socket.url()).pathname.startsWith("/rooms/"),
    );
    await phone.route("**/ice", (route) => {
      requests++;
      return route.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: { iceServers: [{ urls: "turn:turn.cloudflare.com:3478" }] },
      });
    });
    await phone.goto((await link.getAttribute("href"))!);
    for (const page of [laptop, phone])
      await expect(
        page.getByRole("button", { name: /^Connected/ }),
      ).toBeVisible({ timeout: 15000 });
    expect(requests).toBeGreaterThanOrEqual(2);
    const closed = (await signaling).waitForEvent("close");
    await phone.evaluate(() =>
      window.dispatchEvent(new Event("drop-signaling")),
    );
    await closed;
    await phone.getByRole("button", { name: "Clipboard", exact: true }).click();
    await expect(
      laptop.getByRole("heading", { name: "Clipboard", exact: true }),
    ).toBeVisible();
  } finally {
    await phone.close();
  }
});
