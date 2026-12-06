import { afterEach, expect, it, vi } from "vitest";
import { iceResponse } from "./turn";

const ip = "192.0.2.8";
const direct = {
  status: 200,
  servers: [{ urls: ["stun:stun.cloudflare.com:3478"] }],
};
function setup() {
  const limit = vi.fn().mockResolvedValue({ success: true });
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  return {
    request,
    limit,
    env: {
      TURN_KEY_ID: "test/key",
      TURN_KEY_API_TOKEN: "fixture",
      TURN_LIMITER: { limit },
    },
  };
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("trims pasted secrets and reports only the upstream status on rejection", async () => {
  const { request, env } = setup();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  request.mockResolvedValueOnce(
    new Response("private details", { status: 401 }),
  );
  expect(
    await iceResponse(
      {
        ...env,
        TURN_KEY_ID: "  test/key\n",
        TURN_KEY_API_TOKEN: " fixture\r\n",
      },
      ip,
    ),
  ).toEqual(direct);
  expect(request.mock.calls[0]?.[0]).toContain("/keys/test%2Fkey/");
  expect(request.mock.calls[0]?.[1].headers.Authorization).toBe(
    "Bearer fixture",
  );
  expect(warn.mock.calls).toEqual([["TURN provider rejected request", 401]]);
});

it("limits by edge IP before issuing four-hour credentials and strips unsafe endpoints", async () => {
  const { request, limit, env } = setup();
  request.mockResolvedValue(
    Response.json(
      {
        iceServers: [
          {
            urls: [
              "stun:stun.cloudflare.com:3478",
              "stun:stun.cloudflare.com:53",
            ],
          },
          {
            urls: [
              "turn:turn.cloudflare.com:53?transport=udp",
              "turns:turn.cloudflare.com:443?transport=tcp",
              "turn:other.example:3478",
            ],
            username: "short",
            credential: "temporary",
            extra: "discard",
          },
          { urls: "turn:turn.cloudflare.com:3478" },
        ],
      },
      { status: 201 },
    ),
  );
  const answer = await iceResponse(env, ip);
  expect(limit).toHaveBeenCalledWith({ key: ip });
  expect(request).toHaveBeenCalledWith(
    "https://rtc.live.cloudflare.com/v1/turn/keys/test%2Fkey/credentials/generate-ice-servers",
    {
      method: "POST",
      redirect: "manual",
      headers: {
        Authorization: "Bearer fixture",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ttl: 14400 }),
    },
  );
  expect(answer).toEqual({
    status: 200,
    servers: [
      ...direct.servers,
      {
        urls: ["turns:turn.cloudflare.com:443?transport=tcp"],
        username: "short",
        credential: "temporary",
      },
    ],
  });
});

it("issues relay credentials under the Workers fetch rules and never follows a redirect", async () => {
  const { request, env } = setup();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  // Node accepts redirect "error"; the Workers runtime throws on it. Mirror the
  // runtime so a regression fails here instead of only in production.
  request.mockImplementation((_url: string, init: RequestInit) => {
    if (init.redirect !== "follow" && init.redirect !== "manual")
      throw new TypeError(
        'Invalid redirect value, must be one of "follow" or "manual"',
      );
    return Promise.resolve(
      Response.json(
        {
          iceServers: [
            { urls: ["stun:stun.cloudflare.com:3478"] },
            {
              urls: ["turn:turn.cloudflare.com:3478?transport=udp"],
              username: "short",
              credential: "temporary",
            },
          ],
        },
        { status: 201 },
      ),
    );
  });
  expect((await iceResponse(env, ip)).servers).toContainEqual({
    urls: ["turn:turn.cloudflare.com:3478?transport=udp"],
    username: "short",
    credential: "temporary",
  });
  request.mockResolvedValueOnce(
    new Response(null, {
      status: 302,
      headers: { Location: "https://elsewhere.example/" },
    }),
  );
  expect(await iceResponse(env, ip)).toEqual(direct);
  expect(request).toHaveBeenCalledTimes(2);
  expect(warn.mock.calls).toEqual([["TURN provider rejected request", 302]]);
});

it("never calls the provider without both secrets, an IP and limiter approval", async () => {
  const { request, limit, env } = setup();
  expect(
    await iceResponse({ ...env, TURN_KEY_API_TOKEN: undefined }, ip),
  ).toEqual(direct);
  expect(await iceResponse({ ...env, TURN_KEY_ID: undefined }, ip)).toEqual(
    direct,
  );
  expect(await iceResponse(env, null)).toEqual(direct);
  expect(limit).not.toHaveBeenCalled();
  limit.mockResolvedValueOnce({ success: false });
  expect(await iceResponse(env, ip)).toEqual({ ...direct, status: 429 });
  limit.mockRejectedValueOnce(new Error("unavailable"));
  expect(await iceResponse(env, ip)).toEqual(direct);
  expect(request).not.toHaveBeenCalled();
});

it("uses STUN when the upstream fails or sends malformed data", async () => {
  const { request, env } = setup();
  request
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(new Response("denied", { status: 403 }))
    .mockResolvedValueOnce(new Response("bad json"))
    .mockResolvedValueOnce(Response.json({ iceServers: [null] }));
  for (let i = 0; i < 4; i++)
    expect(await iceResponse(env, ip)).toEqual(direct);
});
