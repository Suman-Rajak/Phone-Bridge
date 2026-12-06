# Deploy and rollback runbook

PhoneBridge ships as two Cloudflare pieces: the signaling Worker (`apps/signal`, a Worker with one Durable Object class) and the static site on Cloudflare Pages (`apps/web/dist`). Neither stores user content. Both fit the free plans.

Production today: the site is <https://phonebridge.dpdns.org>, a custom domain on the Pages project `phonebridge` (DNS on Cloudflare; <https://phonebridge-1hk.pages.dev> still works). The signaling Worker is <https://phonebridge-signal.rajaksuman670.workers.dev>; its `ALLOWED_ORIGINS` must list both site origins:

```sh
pnpm --filter @phonebridge/signal exec wrangler deploy --var "ALLOWED_ORIGINS:https://phonebridge.dpdns.org,https://phonebridge-1hk.pages.dev"
```

Cross-network pairing uses Cloudflare Realtime TURN (ADR-0005). Create a TURN key under **Realtime → TURN Server**, then store it on the Worker; without these secrets the Worker serves STUN only:

```sh
pnpm --filter @phonebridge/signal exec wrangler secret put TURN_KEY_ID
pnpm --filter @phonebridge/signal exec wrangler secret put TURN_KEY_API_TOKEN
```

The `TURN_LIMITER` binding in Wrangler limits new credentials to 12 requests per minute per IP per location. It does not cap traffic. Check Realtime usage before and after a test. Never paste the response from `/ice` into a log or screenshot. A rate-limited browser can still pair directly.

Run `pnpm check:turn` after deployment to pair two isolated Chromium contexts against production, first with normal ICE selection and then with relay-only ICE. This consumes a small amount of relay traffic. Only connection types, HTTP statuses and check outcomes are reported. Set `PLAYWRIGHT_CHANNEL=msedge` to use an installed Edge browser.

To verify T22 on physical devices, use a fresh QR with the laptop on Wi-Fi and phone on mobile data. Check matching digits and open **Advanced** on both devices. Record the selected connection type and whether all three channels are open. A direct connection confirms pairing but does not exercise the relay.

A separate, unused Worker named `phonebridge` (a duplicate of the signaling server from an early deploy) once held the custom domain; the domain was moved to the Pages project.

The examples use the Pages project name `phonebridge`, which gives the site `https://phonebridge.pages.dev`. If that name is taken, pick another and use the URL Wrangler prints instead.

## First deploy from a laptop

Run these from the repository root after `pnpm install`.

1. Sign in to Cloudflare. This opens a browser window; approve it there.

   ```sh
   pnpm --filter @phonebridge/signal exec wrangler login
   ```

2. Create the Pages project once.

   ```sh
   pnpm --filter @phonebridge/signal exec wrangler pages project create phonebridge --production-branch main --force
   ```

3. Deploy the signaling Worker and allow only the site's origin. Note the `https://phonebridge-signal.<your-subdomain>.workers.dev` URL it prints. If Cloudflare asks you to choose a workers.dev subdomain, do that first in the dashboard under **Workers & Pages**.

   ```sh
   pnpm --filter @phonebridge/signal exec wrangler deploy --var "ALLOWED_ORIGINS:https://phonebridge.pages.dev"
   ```

4. Build the site against that Worker. `VITE_SIGNAL_URL` is baked into the build.

   PowerShell

   ```powershell
   $env:VITE_SIGNAL_URL = 'https://phonebridge-signal.<your-subdomain>.workers.dev'
   pnpm --filter @phonebridge/web build
   ```

   Bash or Zsh

   ```sh
   VITE_SIGNAL_URL=https://phonebridge-signal.<your-subdomain>.workers.dev pnpm --filter @phonebridge/web build
   ```

5. Upload the site to the production branch.

   ```sh
   pnpm --filter @phonebridge/signal exec wrangler pages deploy ../web/dist --project-name phonebridge --branch main
   ```

## Check the deployment

- Open `https://phonebridge.pages.dev`. The QR code appears within a few seconds and the status reads **Waiting for your phone**. If it says **Couldn’t connect**, `VITE_SIGNAL_URL` or `ALLOWED_ORIGINS` does not match.
- Open `https://phonebridge.pages.dev/diagnostics`. The header reads **Secure page**.
- Check the response headers: `curl -I https://phonebridge.pages.dev/p/check` returns `200` with `referrer-policy: no-referrer`, `x-content-type-options: nosniff` and `x-frame-options: DENY`. The status shows that unknown paths fall back to the app; the headers come from `apps/web/public/_headers`.
- Scan the QR code with a phone on the same Wi-Fi and run the 60-second demo. Record the device run in `docs/test/device-matrix.md`.
- Put the live URL in the README. Then change `og:image` in `apps/web/index.html` to the absolute URL `https://phonebridge.pages.dev/social-preview.png`, because link previews need an absolute address.

## Releases from GitHub Actions

After the first deploy, `.github/workflows/delivery.yml` deploys on every pushed `v*` tag: the Worker first, then the site, then a GitHub Release. Set these up once under the repository's **Settings → Secrets and variables → Actions**, and create environments named `production` and `preview`.

| Kind     | Name                         | Value                                                                                                                      |
| -------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Secret   | `CLOUDFLARE_API_TOKEN`       | An API token from the **Edit Cloudflare Workers** template, with **Account → Cloudflare Pages → Edit** added               |
| Variable | `CLOUDFLARE_ACCOUNT_ID`      | The account ID shown in the Cloudflare dashboard                                                                           |
| Variable | `CLOUDFLARE_PAGES_PROJECT`   | `phonebridge`                                                                                                              |
| Variable | `PRODUCTION_SIGNAL_URL`      | `https://phonebridge-signal.<your-subdomain>.workers.dev`                                                                  |
| Variable | `PRODUCTION_ALLOWED_ORIGINS` | `https://phonebridge.pages.dev` (comma-separated if you add a custom domain)                                               |
| Variable | `PRODUCTION_DEPLOY_ENABLED`  | `true`                                                                                                                     |
| Variable | `PAGES_PREVIEWS_ENABLED`     | `true` only once a separate preview Worker exists                                                                          |
| Variable | `PREVIEW_SIGNAL_URL`         | That preview Worker's URL; its `ALLOWED_ORIGINS` must list each `https://pr-<n>.phonebridge.pages.dev` origin you will use |

Release by pushing a tag from `main`:

```sh
git tag v1.0.0
git push origin v1.0.0
```

Never put the token or account secrets in the repository.

## Roll back

- **Site:** in the Cloudflare dashboard, open **Workers & Pages → phonebridge → Deployments**, choose an earlier production deployment and select **Rollback to this deployment**. `pnpm --filter @phonebridge/signal exec wrangler pages deployment list --project-name phonebridge` lists them.
- **Worker:** list recent versions, then roll back to one.

  ```sh
  pnpm --filter @phonebridge/signal exec wrangler deployments list
  pnpm --filter @phonebridge/signal exec wrangler rollback <version-id>
  ```

- Roll back both together when a protocol change spans them. Rooms last at most 10 minutes, so a rollback only interrupts sessions that are pairing at that moment.
