# ADR 0005 — Use Cloudflare Realtime TURN for relayed connections

Accepted for T22. ADR 0004 already covers PDF export.

Phones on mobile data or behind strict NATs often cannot reach the laptop with STUN alone. Relay those connections through Cloudflare Realtime TURN, which runs on the same account as the signaling Worker and shares a monthly allowance of 1,000 GB with the SFU. Additional usage costs $0.05 per GB. [Cloudflare TURN pricing](https://developers.cloudflare.com/realtime/turn/faq/)

The signaling Worker exposes `GET /ice`. It checks for an allowed site origin and limits issuance to 12 requests per minute per connecting IP at each edge location, asks Cloudflare for credentials that expire after four hours, drops port 53 URLs (browsers block them), and returns `{ iceServers }`. The key ID and API token live only in the Worker secrets `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`; the site never sees them. If the secrets are missing or Cloudflare fails, the Worker returns STUN only.

Both devices fetch `/ice` before creating their peer connection, with a 3-second limit, and fall back to STUN so same-network pairing never waits on the relay. TURN carries only DTLS-encrypted traffic, so the relay cannot read content; the fingerprint pin and SAS check are unchanged. The connection doctor shows **TURN relay** when the selected candidate pair uses it.

[Metered](https://www.metered.ca/pricing) lists a 500 MB monthly trial allowance and would require another account. Hosting coturn would require maintaining a separate server. Pricing checked on 2026-12-06.

The [rate limiter](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) is approximate and local to each Cloudflare location. An Origin header can be spoofed outside a browser. The limiter reduces issuance abuse but cannot cap bandwidth or prevent distributed abuse. Monitor usage and revoke the TURN key if needed. A missing client address, a failed limiter or missing secrets never trigger issuance. [Credential generation](https://developers.cloudflare.com/realtime/turn/generate-credentials/)
