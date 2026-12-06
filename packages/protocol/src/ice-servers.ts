import { z } from "zod";

// Keep the browser and Worker on the same small subset of ICE URLs.
const urlSchema = z
  .string()
  .max(256)
  .regex(
    /^(?:stun:stun\.cloudflare\.com:(?:3478|443)|turn:turn\.cloudflare\.com:(?:3478|443|80)(?:\?transport=(?:udp|tcp))?|turns:turn\.cloudflare\.com:(?:5349|443)(?:\?transport=tcp)?)$/,
  );
const entry = z.object({
  urls: z.union([z.string(), z.array(z.string()).max(16)]),
  username: z.string().trim().min(1).max(512).optional(),
  credential: z.string().min(1).max(512).optional(),
});
const response = z.object({ iceServers: z.array(z.unknown()).max(8) });

/** Accept Cloudflare STUN endpoints and only authenticated TURN endpoints. */
export function parseIceServers(body: unknown) {
  const result = response.safeParse(body);
  if (!result.success) return [];
  const servers: { urls: string[]; username?: string; credential?: string }[] =
    [];
  for (const raw of result.data.iceServers) {
    const parsed = entry.safeParse(raw);
    if (!parsed.success) continue;
    const { urls, username, credential } = parsed.data;
    const valid = (Array.isArray(urls) ? urls : [urls]).filter(
      (url) => urlSchema.safeParse(url).success,
    );
    const stun = valid.filter((url) => url.startsWith("stun:"));
    const turn = valid.filter((url) => url.startsWith("turn"));
    if (stun.length) servers.push({ urls: stun });
    if (turn.length && username && credential)
      servers.push({ urls: turn, username, credential });
  }
  return servers;
}

export const keepalivePing = z.literal("ping");
export const keepalivePong = z.literal("pong");
