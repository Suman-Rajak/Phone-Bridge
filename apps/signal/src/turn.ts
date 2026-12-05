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
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN || !ip) return direct;
  try {
    // Fail closed for issuance. Direct connections can still use STUN.
    const { success } = await env.TURN_LIMITER.limit({ key: ip });
    if (!success) return { ...direct, status: 429 };
    const response = await fetch(
      "https://rtc.live.cloudflare.com/v1/turn/keys/" +
        encodeURIComponent(env.TURN_KEY_ID) +
        "/credentials/generate-ice-servers",
      {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + env.TURN_KEY_API_TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: 4 * 60 * 60 }),
      },
    );
    if (!response.ok) return direct;
    const servers = parseIceServers(await response.json());
    return servers.length ? { status: 200, servers } : direct;
  } catch {
    // Limiter and provider failures must not prevent same-network pairing.
    return direct;
  }
}
