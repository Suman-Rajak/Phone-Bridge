# PhoneBridge Codex evidence

This snapshot covers 47 commits reachable from [ea96520](https://github.com/Suman-Rajak/Phone-Bridge/commit/ea9652046c34a9dd9995bb6a4cb5b717108f3f46). Commit trailers supply the model, effort, reason, surface and capabilities below. [Full ledger](evidence.json) · [Session notes](sessions/) · [Screenshots](screenshots/) · [Original source comparison](audit-2026-11-29.md)

## Understand

[docs/understand](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/understand) · [docs/test/results/smartdoc.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/test/results/smartdoc.md)

- [44dd07e](https://github.com/Suman-Rajak/Phone-Bridge/commit/44dd07e05e629b421c2aed354a22270a0b5f11ca) T02: Capability diagnostics and HTTPS development guide (#3) — gpt-6.2-sol, medium (app). Verify browser support and implement focused diagnostics with clear tests. Capabilities — image-input, github-actions, exec. [PR #3](https://github.com/Suman-Rajak/Phone-Bridge/pull/3).
- [dbba033](https://github.com/Suman-Rajak/Phone-Bridge/commit/dbba033d0957bdb3c4d3cee211aaacfde0a034a3) T03: Vision research and document detection (#4) — gpt-6.2-sol, medium (app). User approved medium for the OpenCV research and implementation. Capabilities — exec, github-actions. [PR #4](https://github.com/Suman-Rajak/Phone-Bridge/pull/4).

## Plan

[docs/ROADMAP.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/ROADMAP.md) · [docs/design](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/design) · [docs/plan](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/plan)

- [3e4eb44](https://github.com/Suman-Rajak/Phone-Bridge/commit/3e4eb44ab5f5825da3b01d033ab51677ccec34c8) T04: Plan, design, and protocol package (#5) — gpt-6.2-sol, medium (app). Continued the requested roadmap run at the configured effort. Capabilities — exec, github-actions. [PR #5](https://github.com/Suman-Rajak/Phone-Bridge/pull/5).
- [5a949c9](https://github.com/Suman-Rajak/Phone-Bridge/commit/5a949c9166aff890cf56a6b60f4fdf841a13ee71) docs(roadmap): update requirements and record feature progress — GPT-6.2 Astra, high (app). Preserved the updated roadmap, decisions and progress notes as supplied.

## Build

[apps](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/apps) · [packages](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/packages)

- [c5cda42](https://github.com/Suman-Rajak/Phone-Bridge/commit/c5cda42842b113bc106822e6b0481db6d077970a) build(repo): establish the PhoneBridge workspace — gpt-6.2-sol, medium (app). Workspace foundation and acceptance checks from a clear specification. Capabilities — github-actions, exec.
- [11b189c](https://github.com/Suman-Rajak/Phone-Bridge/commit/11b189ca994edf555ce4543d470e51d033491278) T01D: Design system and app shell (#2) — gpt-6.2-sol, medium (app). Build and verify shared layouts and accessible browser controls. Capabilities — image-input, github-actions, exec. [PR #2](https://github.com/Suman-Rajak/Phone-Bridge/pull/2).
- [b1d82ad](https://github.com/Suman-Rajak/Phone-Bridge/commit/b1d82ade07a8dc62ff2dbe1229be758b4701a49c) T05: Signaling Worker (#7) — gpt-6.2-sol, medium (app). Continued the requested roadmap run at the configured effort. Capabilities — skill:add-protocol-message, exec, github-actions. [PR #7](https://github.com/Suman-Rajak/Phone-Bridge/pull/7).
- [f8107f8](https://github.com/Suman-Rajak/Phone-Bridge/commit/f8107f8b835727b9054c040936ba5199e28ae146) T06: Pair phone and laptop over WebRTC (#8) — GPT-6.2 Sol, medium (app). Continue the roadmap at the configured effort with unit and real-browser verification. Capabilities — exec, github-actions. [PR #8](https://github.com/Suman-Rajak/Phone-Bridge/pull/8).
- [25932a9](https://github.com/Suman-Rajak/Phone-Bridge/commit/25932a9676bb0c0dfa524657b438cf3c47a54408) T08: Detect document corners in the phone preview (#10) — GPT-6.2 Sol, medium (app). Continue the roadmap at the configured effort and verify the scanner with camera and browser tests. Capabilities — image-input, skill:vision-bench, exec, github-actions. [PR #10](https://github.com/Suman-Rajak/Phone-Bridge/pull/10).
- [9b2ca62](https://github.com/Suman-Rajak/Phone-Bridge/commit/9b2ca62718f102e14563132d02374fe065a16678) T09: Capture documents and verify scan transfers (#11) — GPT-6.2 Sol, medium (app). Continue the configured roadmap run and test capture and verified delivery against a real WebRTC session. Capabilities — image-input, skill:add-protocol-message, exec, github-actions. [PR #11](https://github.com/Suman-Rajak/Phone-Bridge/pull/11).
- [c5a5cc6](https://github.com/Suman-Rajak/Phone-Bridge/commit/c5a5cc68b3e1caf82ee9dd9160479940aea568ff) T10: Straighten and edit scanned pages in a tray (#12) — GPT-6.2 Sol, medium (app). Continue the configured roadmap run and verify page processing with synthetic geometry and browser actions. Capabilities — image-input, skill:add-protocol-message, exec, github-actions. [PR #12](https://github.com/Suman-Rajak/Phone-Bridge/pull/12).
- [d94e56a](https://github.com/Suman-Rajak/Phone-Bridge/commit/d94e56a0347c7bab8775c0151a0086d1002787e5) T11: Export ordered scans to a target PDF size (#13) — GPT-6.2 Sol, medium (app). Continue the configured roadmap run and validate the size target with independent PDF parsing. Capabilities — image-input, skill:bug-fix, exec, github-actions. [PR #13](https://github.com/Suman-Rajak/Phone-Bridge/pull/13).
- [d895ce9](https://github.com/Suman-Rajak/Phone-Bridge/commit/d895ce9058e9d67a0bd3cac3edac78106c2b1b26) T13: Transfer verified files between paired devices (#14) — GPT-6.2 Sol, medium (app). Continue the configured roadmap run and verify two-way large files, backpressure, and cancellation in Chromium. Capabilities — image-input, exec, github-actions. [PR #14](https://github.com/Suman-Rajak/Phone-Bridge/pull/14).
- [97f607a](https://github.com/Suman-Rajak/Phone-Bridge/commit/97f607a2350ea07a3b43dcb81394adb8e079ca92) T14: Share text between paired devices (#15) — GPT-6.2 Sol, medium (app). Implemented the scoped clipboard flow and tested permission fallback and adjacent scanner behavior. Capabilities — exec, github-actions, skill:bug-fix. [PR #15](https://github.com/Suman-Rajak/Phone-Bridge/pull/15).
- [fc2c154](https://github.com/Suman-Rajak/Phone-Bridge/commit/fc2c1549cce9718d779d733753cfb11be843bc06) T16: Share and flatten the live document camera (#16) — GPT-6.2 Astra, high (app). Implemented and tested the live WebRTC and perspective rendering path at the requested effort. Capabilities — exec, github-actions, image-input. [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16).
- [9b85ce2](https://github.com/Suman-Rajak/Phone-Bridge/commit/9b85ce2030683dc0cedc6be7ddf93c6ab8251cc0) feat(sensors): add pointer tracking and realtime benchmarks — GPT-6.2 Astra, high (app). Grouped the existing sensor pipeline with its trace measurements.
- [59d8688](https://github.com/Suman-Rajak/Phone-Bridge/commit/59d8688bd20a5e7acd8d40cd43c6d4d7043e7dd8) feat(rtc): support camera quality changes and presenter controls — GPT-6.2 Astra, high (app). Reviewed the protocol and RTC changes as one transport update.
- [de2fd76](https://github.com/Suman-Rajak/Phone-Bridge/commit/de2fd76b8e6eff05befdeb6b99f5b3623b5d50e9) feat(web): integrate live tracking and PDF presentation — GPT-6.2 Astra, high (app). Kept the shared shell, styles and workspace dependencies with the new views.
- [2728d9d](https://github.com/Suman-Rajak/Phone-Bridge/commit/2728d9df3fafd4a988f0c20899ffb1f12ff8ca0b) feat(clipboard): share verified clipboard images — GPT-6.2 Astra, high (app). Grouped image clipboard handling with the associated file transfer changes.
- [f5352f6](https://github.com/Suman-Rajak/Phone-Bridge/commit/f5352f6994d4950ab1b0b586c89c6fdf86998ca9) feat(pairing): identify paired devices and show connection feedback — GPT-6.2 Astra, high (app). Grouped the existing pairing and device-name changes with their protocol and timing evidence.
- [55ee32d](https://github.com/Suman-Rajak/Phone-Bridge/commit/55ee32d1624a36f3216192d7d76b757b61fbc724) feat(doccam): compare the outlined camera feed with the flattened page — GPT-6.2 Astra, high (app). Kept the live comparison implementation with its geometry checks and screenshot.
- [18a2f82](https://github.com/Suman-Rajak/Phone-Bridge/commit/18a2f82ad7bf8044a2e7cb1fec3b2b1df97af380) feat(demo): add the guided landing flow and sample assets — GPT-6.2 Astra, high (app). Grouped the guided flow, shared interface changes, and reproducible demo assets.
- [f4bd599](https://github.com/Suman-Rajak/Phone-Bridge/commit/f4bd5997c11fa72a520ae8345fd8b0dcb7c6f47c) T17: Ship the tracked camera, presenter, clipboard and guided demo (#17) — GPT-6.2 Astra, high (app). Integrated the roadmap features after the full hosted suite passed. Capabilities — github-actions. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).
- [f374854](https://github.com/Suman-Rajak/Phone-Bridge/commit/f3748542e5c07046acf19555b6b0dc5a528412d8) T28: Limit automatic clipboard image previews to 16 megapixels (#21) — GPT-6.2 Astra, high (app). Implemented the approved finding disposition and verified the paired-browser regression. Capabilities — skill:bug-fix. [PR #21](https://github.com/Suman-Rajak/Phone-Bridge/pull/21).

## Test

[e2e](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/e2e) · [bench](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/bench) · [docs/test](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/test)

- [d986e52](https://github.com/Suman-Rajak/Phone-Bridge/commit/d986e527c809e2133f7ff65665af47c3fc394e01) T07: Prepare real-device pairing checks (#9) — GPT-6.2 Sol, medium (app). Prepare the physical-device test matrix at the configured effort for the continuous roadmap run. Capabilities — exec, github-actions. [PR #9](https://github.com/Suman-Rajak/Phone-Bridge/pull/9).
- [30d533e](https://github.com/Suman-Rajak/Phone-Bridge/commit/30d533ec08daf2e0f828939c99ea7dae9e1ace2c) test(e2e): cover camera quality, presentation and clipboard flows — GPT-6.2 Astra, high (app). Preserved browser coverage and captured evidence for the pending features.
- [a654587](https://github.com/Suman-Rajak/Phone-Bridge/commit/a654587e6ba50651b4c8dfa8e5a8c2eb85d858e3) bench(vision): record the first official SmartDoc measurement — GPT-6.2 Astra, high (app). Reproduced the container mismatch and verified two independent official sample runs. Capabilities — skill:vision-bench, skill:bug-fix.
- [d6220b6](https://github.com/Suman-Rajak/Phone-Bridge/commit/d6220b6acb49e06f82ea7cc21d639ba7c9fe67a3) test(web): verify the final shell and stable camera and theme states — GPT-6.2 Astra, high (app). Diagnosed the hosted assertions and integrated the prepared T26 shell corrections. Capabilities — skill:bug-fix, github-actions.
- [4e1f748](https://github.com/Suman-Rajak/Phone-Bridge/commit/4e1f7484cb7737a816c4d37bc5eada27382a329b) test(vision): integrate feature checks and link the baseline review — GPT-6.2 Astra, high (app). Integrated the reviewed benchmark with the latest feature branch.
- [a1ded98](https://github.com/Suman-Rajak/Phone-Bridge/commit/a1ded986ead37966e37142b01621af6fd5de2a07) test(vision): exercise the hosted regression gate with a temporary drop — GPT-6.2 Astra, high (app). The roadmap requires a real failing CI run before reverting the probe. Capabilities — github-actions.
- [7bea2d7](https://github.com/Suman-Rajak/Phone-Bridge/commit/7bea2d773a764e971bb98f90358f53b94ec5f790) test(vision): restore measured scores after the hosted regression probe — GPT-6.2 Astra, high (app). The hosted gate rejected the deliberate drop on the official nine-frame sample. Capabilities — github-actions.
- [a41119f](https://github.com/Suman-Rajak/Phone-Bridge/commit/a41119fdb35388ee345a2fbfaec1b58e70ff7019) docs(vision): record hosted gate failure and recovery — GPT-6.2 Astra, high (app). Linked the real failing and recovered benchmark runs. Capabilities — github-actions.

## Review

[docs/design/threat-model.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/design/threat-model.md)

No commit in this revision carries this stage trailer.

## Document

[README.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/README.md) · [docs/evidence/sessions](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/evidence/sessions)

- [7a17e32](https://github.com/Suman-Rajak/Phone-Bridge/commit/7a17e32b4950287a5f17e402cb5fb55199eaf242) docs(evidence): record demo results and updated roadmap progress — GPT-6.2 Astra, high (app). Preserved the supplied measurements, screenshots, decisions, and remaining human checkpoints.
- [0cc2338](https://github.com/Suman-Rajak/Phone-Bridge/commit/0cc2338fbe631f94ff8e9f3b8d256e30cb87e084) docs(evidence): link task artifacts and qualify authoring provenance — GPT-6.2 Astra, high (app). Audited the historical claims, original tracker edit, verification artifacts and gaps. Capabilities — exec.
- [a9445af](https://github.com/Suman-Rajak/Phone-Bridge/commit/a9445af4aa5162dc6c0b877f4b3266d1e9d83d1b) docs(evidence): describe the build and verification for five tasks — GPT-6.2 Astra, high (app). Matched each task summary to the recorded implementation and verification.

## Ship

[docs/ship](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/docs/ship)

No commit in this revision carries this stage trailer.

## Automate

[.github/workflows](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/.github/workflows) · [.agents/skills](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/.agents/skills) · [scripts/evidence.ts](https://github.com/Suman-Rajak/Phone-Bridge/tree/ea9652046c34a9dd9995bb6a4cb5b717108f3f46/scripts/evidence.ts)

- [22349e3](https://github.com/Suman-Rajak/Phone-Bridge/commit/22349e35074a73dbfaaf6516c70319440cb22173) T04S: Repository Codex skills (#6) — gpt-6.2-sol, medium (app). Author focused workflows and verify them with repository fixtures. Capabilities — skill:skill-creator, skill:add-protocol-message, skill:vision-bench, skill:bug-fix, exec. [PR #6](https://github.com/Suman-Rajak/Phone-Bridge/pull/6).
- [9d73bc1](https://github.com/Suman-Rajak/Phone-Bridge/commit/9d73bc1a9f7d08645e343cdc12262384c9737275) feat(evidence): export reproducible commit attribution by revision — GPT-6.2 Astra, high (app). Compared the exported fields and commit graph to Git before publishing the snapshot. Capabilities — exec.
- [29f52ea](https://github.com/Suman-Rajak/Phone-Bridge/commit/29f52ea14cc657231366e97cae0dfa19729a3d3b) ci(vision): gate pull requests on the measured SmartDoc score — GPT-6.2 Astra, high (app). Verified comparable runs, the tolerated drop and archive integrity. Capabilities — skill:vision-bench, github-actions.
- [3c0bd03](https://github.com/Suman-Rajak/Phone-Bridge/commit/3c0bd03a3e6ec4a5b19ac35db83b3ca8a1b00bf4) ci(vision): fetch a cold cache from the official archive endpoints — GPT-6.2 Astra, high (app). Hosted Node downloads returned HTTP 403 before scoring. Capabilities — github-actions.
- [73c7102](https://github.com/Suman-Rajak/Phone-Bridge/commit/73c7102bc271e3c6e73797c4cbd90ce362e5782e) ci(vision): verify the gate against the merged reference — GPT-6.2 Astra, high (app). Retained the measured failure and restored the unchanged detector on main.
- [ee4e462](https://github.com/Suman-Rajak/Phone-Bridge/commit/ee4e46236134db0b497c5d4b5b8427c5c473145c) T12: Gate CI on the official SmartDoc benchmark (#20) — GPT-6.2 Astra, high (app). Verified the regression threshold with a temporary hosted failure and a passing revert. Capabilities — github-actions, skill:vision-bench. [PR #20](https://github.com/Suman-Rajak/Phone-Bridge/pull/20).
- [1f7d0ca](https://github.com/Suman-Rajak/Phone-Bridge/commit/1f7d0ca8bf0ddcbbda5698887fdafbcf46de2d78) chore(automation): link the identical merged T12 base — GPT-6.2 Astra, high (app). Aligned identical trees after the required squash merge without rewriting history.
- [8ff6bae](https://github.com/Suman-Rajak/Phone-Bridge/commit/8ff6bae82632aee123ce90ebd4dab5f73e15c8ae) ci(automation): schedule measurements and verify deployment packages — GPT-6.2 Astra, high (app). Reused the measured gate and kept live Cloudflare deployments pending as requested. Capabilities — scheduled-task, github-actions.
- [fe8c961](https://github.com/Suman-Rajak/Phone-Bridge/commit/fe8c9611c98110e63cf60a162fbdeb29ef7beb86) feat(evidence): generate and display lifecycle records from Git history — GPT-6.2 Astra, high (app). Verified the ledger, stage views and browser checks against repository history. Capabilities — github-actions, scheduled-task.
- [ea96520](https://github.com/Suman-Rajak/Phone-Bridge/commit/ea9652046c34a9dd9995bb6a4cb5b717108f3f46) chore(automation): include the verified clipboard fix — GPT-6.2 Astra, high (app). Generated the evidence snapshot from the integrated feature history.

## GitHub reviews

No submitted Codex connector review found in the queried PRs.

GitHub reviews last checked on 2026-11-30.

Rebuild with `pnpm evidence --write ea9652046c34a9dd9995bb6a4cb5b717108f3f46`. Add `--github` to refresh submitted reviews.
