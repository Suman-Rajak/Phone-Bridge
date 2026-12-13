# Contributing to PhoneBridge

Start with the [roadmap](docs/ROADMAP.md) and [repository instructions](AGENTS.md). Follow the [clean setup](README.md#run-it-yourself), then branch from current main using the task ID and a short name.

## Verify the change

For measurement updates, record the date, device and method in [test results](docs/test/results/). Check the generated page at `/results` and run `pnpm test:e2e results.spec` to verify its source links and layout.

Run the README checks and the SmartDoc gate. For a bug, capture a failing test first and link the fix in the [bug log](docs/test/bug-log.md). For UI changes check both themes at 1440 × 900 and 390 × 844, keyboard navigation and axe results. Keep the 360 px phone layout usable.

Keep messages and their tests in the protocol package and update the [wire specification](docs/design/protocol.md). Propose new dependencies in a design decision before adding them. Keep local configuration, datasets and private media out of commits.

## Open a pull request

Start the title with the task ID. Explain the user impact, tests, risks and self-review. Include the actual Codex model, effort and capabilities in commit trailers when applicable. Link the PR from the session evidence and progress log. Security reviews require a maintainer merge.

Use `pnpm evidence` to inspect trailers and `pnpm assets:demo` to regenerate sample PDFs and branding. See the [automation guide](docs/automate/automations.md) for refreshing the published evidence.
