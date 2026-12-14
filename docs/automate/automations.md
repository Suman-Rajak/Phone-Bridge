# PhoneBridge automation

## Benchmarks and dependencies

The SmartDoc PR gate and nightly measurement use the same setup and checksum-verified archive. The nightly job runs at 19:15 UTC. Each completed measurement on the default branch produces a JSON file under `docs/test/results/` with the source revision, workflow URL, device, frame count, score, baseline and pass flag. A download failure yields no measurement. PRs exercise measurement and artifact creation with read-only repository access. [Nightly workflow](../../.github/workflows/nightly.yml) · [Gate](../../.github/workflows/vision.yml)

The Codex app task **PhoneBridge nightly benchmark review** is scheduled for 02:45 Asia/Kolkata daily. The [December 14 screenshot](../evidence/screenshots/codex/T31-scheduled.png) shows previous runs and a paused schedule. When active, the task compares the latest measured score to the baseline, checks dependency updates with `pnpm outdated --recursive`, and opens or updates a regression issue when the measured drop exceeds 0.02. The app task ID is `phonebridge-nightly-benchmark-review`. Its configuration is local to the maintainer's Codex app. The separate GitHub workflow provides the public measurement history.

## Evidence and browser checks

Run `pnpm exec playwright install chromium` and `pnpm evidence:screenshots` from the repository root. This starts local test servers, uses synthetic camera and motion inputs and visits public GitHub pages in a signed-out browser. Inspect the [dated index](../evidence/screenshots/README.md) and images before committing. The [weekly job](../../.github/workflows/screenshots.yml) runs Mondays at 06:30 UTC. Its separate publish job requires a successful capture.

Run `pnpm evidence --write HEAD --github` in a full clone with the GitHub CLI signed in. It reads commit trailers through Git and fetches submitted connector reviews for up to 1,000 PRs. Without `--github` it retains the previous review collection date and links. The generated Markdown and JSON share a source revision. The web app loads that JSON at `/built-with-codex`. The historical source comparison and task notes remain available from the pack. [Generator](../../scripts/evidence.ts) · [Evidence pack](../evidence/EVIDENCE.md)

The compatibility workflow runs the diagnostics and evidence-page flows in Firefox and WebKit. These smoke checks run alongside the Chromium suite and produce separate results for each engine. [Browser workflow](../../.github/workflows/browser-compatibility.yml)

## Delivery

Every PR builds the Pages site and dry-runs the signaling Worker bundle. Production runs on [Cloudflare Pages](https://phonebridge.dpdns.org/) with a separate signaling Worker. See the [deployment runbook](../ship/runbook.md) for manual releases. The preview job accepts same-repository PRs and publishes the static build to the branch `pr-<number>`. Configure the preview Worker to allow the HTTPS origin of the Pages preview. A version tag such as `v1.0.0` can deploy the production Worker and Pages site and publish a GitHub Release after the production environment is enabled. [Delivery workflow](../../.github/workflows/delivery.yml)

Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_PAGES_PROJECT` as GitHub Actions variables and store `CLOUDFLARE_API_TOKEN` as an environment secret. Configure the public `PREVIEW_SIGNAL_URL` and `PRODUCTION_SIGNAL_URL` as repository variables for the web build. Use `PRODUCTION_ALLOWED_ORIGINS` for the HTTPS production site origin. Enable `PAGES_PREVIEWS_ENABLED` and `PRODUCTION_DEPLOY_ENABLED` independently when their targets are ready. The Pages production branch must match the repository's default branch.
