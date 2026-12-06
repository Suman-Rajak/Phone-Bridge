import { parseIceServers } from "@phonebridge/protocol";

export interface TurnEnv {
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
  TURN_LIMITER: {
    limit(options: { key: string }): Promise<{ success: boolean }>;
  };
}
const direct = {
  status: 200,
  servers: [{ urls: ["stun:stun.cloudflare.com:3478"] }],
};

/** Called only after the Worker checks the requesting origin. Never log the key or response. */
export async function iceResponse(env: TurnEnv, ip: string | null) {
  const id = env.TURN_KEY_ID?.trim();
  const token = env.TURN_KEY_API_TOKEN?.trim();
  if (!id || !token || !ip) return direct;
  let stage = "limiter";
  try {
    // Fail closed for issuance. Direct connections can still use STUN.
    const { success } = await env.TURN_LIMITER.limit({ key: ip });
    if (!success) return { ...direct, status: 429 };
    stage = "provider";
    const response = await fetch(
      "https://rtc.live.cloudflare.com/v1/turn/keys/" +
        encodeURIComponent(id) +
        "/credentials/generate-ice-servers",
      {
        method: "POST",
        // Workers reject redirect "error" with a TypeError, which silently
        // turned every request into STUN only. "manual" hands back any 3xx
        // unfollowed, and the response.ok check below then refuses it.
        redirect: "manual",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: 4 * 60 * 60 }),
      },
    );
    if (!response.ok) {
      console.warn("TURN provider rejected request", response.status);
      return direct;
    }
    stage = "validation";
    const servers = parseIceServers(await response.json());
    if (!servers.some((server) => server.credential))
      console.warn("TURN response missing usable relay");
    return servers.length ? { status: 200, servers } : direct;
  } catch {
    // Exceptions can include the provider URL containing the key ID.
    console.warn("TURN fallback during", stage);
    return direct;
  }
}
