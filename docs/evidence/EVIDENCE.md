# PhoneBridge Codex evidence

[Public results and measurement sources](sessions/T27R.md) · [Weekly evidence captures](sessions/T27E.md)

[Corner refinement](sessions/T39.md) · [Drawing tablet](sessions/T35.md) · [Signing](sessions/T36.md) · [TURN verification](sessions/T22.md) · [Speaker view](sessions/T34.md) · [Slides from the phone](sessions/T33.md) · [Show on screen](sessions/T32.md) · [Submission check](sessions/T31.md) · [Screenshot index](screenshots/README.md) · [Production site](https://phonebridge.dpdns.org/)

This snapshot covers 40 commits reachable from [0646898](https://github.com/Suman-Rajak/Phone-Bridge/commit/06468983784880bc399d85470ed84ba43fabcaf2). Commit trailers supply the model, effort, reason, surface and capabilities below. [Full ledger](evidence.json) · [Session notes](sessions/) · [Screenshots](screenshots/) · [Original source comparison](audit-2026-11-29.md)

See the [December 4 model and effort correction](sessions/T31.md#model-and-effort-correction) when reading the original commit trailers.

The [pre-squash evidence snapshot](https://github.com/Suman-Rajak/Phone-Bridge/blob/1941c2b/docs/evidence/EVIDENCE.md) preserves the individual task commits. The [T26R session](sessions/T26R.md) links the redesign to its tests, screenshots and PR.

## Understand

[docs/understand](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/understand) · [docs/test/results/smartdoc.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/test/results/smartdoc.md)

- [44dd07e](https://github.com/Suman-Rajak/Phone-Bridge/commit/44dd07e05e629b421c2aed354a22270a0b5f11ca) T02: Capability diagnostics and HTTPS development guide (#3) — gpt-6.2-sol, medium (app). Verify browser support and implement focused diagnostics with clear tests. Capabilities — image-input, github-actions, exec. [PR #3](https://github.com/Suman-Rajak/Phone-Bridge/pull/3).
- [dbba033](https://github.com/Suman-Rajak/Phone-Bridge/commit/dbba033d0957bdb3c4d3cee211aaacfde0a034a3) T03: Vision research and document detection (#4) — gpt-6.2-sol, medium (app). User approved medium for the OpenCV research and implementation. Capabilities — exec, github-actions. [PR #4](https://github.com/Suman-Rajak/Phone-Bridge/pull/4).

## Plan

[docs/ROADMAP.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/ROADMAP.md) · [docs/design](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/design) · [docs/plan](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/plan)

- [3e4eb44](https://github.com/Suman-Rajak/Phone-Bridge/commit/3e4eb44ab5f5825da3b01d033ab51677ccec34c8) T04: Plan, design, and protocol package (#5) — gpt-6.2-sol, medium (app). Continued the requested roadmap run at the configured effort. Capabilities — exec, github-actions. [PR #5](https://github.com/Suman-Rajak/Phone-Bridge/pull/5).

## Build

[apps](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/apps) · [packages](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/packages)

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
- [f4bd599](https://github.com/Suman-Rajak/Phone-Bridge/commit/f4bd5997c11fa72a520ae8345fd8b0dcb7c6f47c) T17: Ship the tracked camera, presenter, clipboard and guided demo (#17) — GPT-6.2 Astra, high (app). Integrated the roadmap features after the full hosted suite passed. Capabilities — github-actions. [PR #17](https://github.com/Suman-Rajak/Phone-Bridge/pull/17).
- [f374854](https://github.com/Suman-Rajak/Phone-Bridge/commit/f3748542e5c07046acf19555b6b0dc5a528412d8) T28: Limit automatic clipboard image previews to 16 megapixels (#21) — GPT-6.2 Astra, high (app). Implemented the approved finding disposition and verified the paired-browser regression. Capabilities — skill:bug-fix. [PR #21](https://github.com/Suman-Rajak/Phone-Bridge/pull/21).
- [7842aae](https://github.com/Suman-Rajak/Phone-Bridge/commit/7842aae4c323096a55807fea3403c65bd5de31bb) feat(web): refresh paired tools and stabilize document capture — GPT-6, high (app). Verify the coordinated UI, pairing and vision changes against the revised roadmap. Capabilities — exec, image-input.
- [51a1329](https://github.com/Suman-Rajak/Phone-Bridge/commit/51a13292f9dcabfa60bac9535570a739c26686f8) T26R: Refresh paired tools and stabilize document capture (#23) — GPT-6.2 Astra, medium (app). Validate the paired tools, document tracking and browser regressions before integration. Capabilities — exec, github-actions, image-input. [PR #23](https://github.com/Suman-Rajak/Phone-Bridge/pull/23).

## Test

[e2e](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/e2e) · [bench](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/bench) · [docs/test](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/test)

- [d986e52](https://github.com/Suman-Rajak/Phone-Bridge/commit/d986e527c809e2133f7ff65665af47c3fc394e01) T07: Prepare real-device pairing checks (#9) — GPT-6.2 Sol, medium (app). Prepare the physical-device test matrix at the configured effort for the continuous roadmap run. Capabilities — exec, github-actions. [PR #9](https://github.com/Suman-Rajak/Phone-Bridge/pull/9).
- [9e1d5d4](https://github.com/Suman-Rajak/Phone-Bridge/commit/9e1d5d428a001fc443edd9baa916829287cb4890) bench(nightly): record SmartDoc measurement for 2026-12-01 — none, low (none). Scheduled Actions recorded the detector output. Capabilities — github-actions.
- [b54f870](https://github.com/Suman-Rajak/Phone-Bridge/commit/b54f87075ca85842021203dca48c0d077d1e35ae) test(presenter): open the laptop tool before selecting a deck — GPT-6, high (app). Exercise the visible presenter flow after the tool navigation redesign. Capabilities — exec, skill:bug-fix.
- [df55c89](https://github.com/Suman-Rajak/Phone-Bridge/commit/df55c897d68e6fb68ede8856ba5f5d5f563c2d82) test(web): check contrast after entrance and follow phone tool selection — GPT-6, high (app). Reproduce and resolve browser timing failures across paired tabs. Capabilities — exec, skill:bug-fix, github-actions.
- [0ba1ae3](https://github.com/Suman-Rajak/Phone-Bridge/commit/0ba1ae3fc82a3950151f98b61c4e4fd4146f6633) test(theme): wait for the exact restored background after reload — GPT-6.2 Astra, medium (app). Reproduce the hosted transition race and verify the unchanged colour assertion three times. Capabilities — skill:bug-fix, exec, github-actions.
- [b1f1d0a](https://github.com/Suman-Rajak/Phone-Bridge/commit/b1f1d0afe629866dce7e9712c46077a8aae39976) test(theme): include the verified T30 browser check — GPT-6.2 Astra, medium (app). Keep submission verification aligned with the documentation branch.
- [d9ec8dd](https://github.com/Suman-Rajak/Phone-Bridge/commit/d9ec8dd9a2518567165a40a41b48aa933474eeb1) bench(nightly): record SmartDoc measurement for 2026-12-02 — none, low (none). Scheduled Actions recorded the detector output. Capabilities — github-actions.

## Review

[docs/design/threat-model.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/design/threat-model.md)

- [f2e8b5b](https://github.com/Suman-Rajak/Phone-Bridge/commit/f2e8b5b40912ac11c7bdb3034d918efcf038467c) docs(review): audit task records and submission evidence — GPT-6, high (app). Match public evidence against all roadmap tasks and check reachable Git content. Capabilities — exec, github-actions.

## Document

[README.md](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/README.md) · [docs/evidence/sessions](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/evidence/sessions)

- [8f20c15](https://github.com/Suman-Rajak/Phone-Bridge/commit/8f20c15593cae5a94bb2f1ce6c378dacdc7e7c7e) docs(evidence): link redesign verification and the live custom domain — GPT-6, high (app). Cross-check the updated roadmap and design against the live domain, regression tests and visual evidence. Capabilities — exec, image-input, github-actions.
- [4074787](https://github.com/Suman-Rajak/Phone-Bridge/commit/407478719a23e8afad649589db23f1d8371673ef) docs(product): guide users through pairing, tools and clean setup — GPT-6, high (app). Verify setup, package documentation and user guidance across the redesigned flows. Capabilities — exec, image-input.
- [bcb9556](https://github.com/Suman-Rajak/Phone-Bridge/commit/bcb95562ba9fdb409663c6d190121814c38d988a) docs(evidence): publish the eight-stage ledger and submission links — GPT-6, high (app). Validate generated attribution and local documentation links. Capabilities — exec, github-actions.
- [94a07b2](https://github.com/Suman-Rajak/Phone-Bridge/commit/94a07b2174ce77e7492f71ace2b244b44b74d7c6) docs(evidence): record the visible Codex setting and link the correction — GPT-6.2 Astra, medium (app). Ground model and effort attribution in the visible PhoneBridge thread. Capabilities — exec, image-input, skill:computer-use, github-actions.
- [1f2a6fa](https://github.com/Suman-Rajak/Phone-Bridge/commit/1f2a6fa219851e71990a8d7882f12ffae206341d) T30: Document the live tools and clean developer setup (#24) — GPT-6.2 Astra, medium (app). Verify clean setup, the user guides and browser flows against the redesigned tools. Capabilities — exec, github-actions, image-input. [PR #24](https://github.com/Suman-Rajak/Phone-Bridge/pull/24).
- [0646898](https://github.com/Suman-Rajak/Phone-Bridge/commit/06468983784880bc399d85470ed84ba43fabcaf2) docs(evidence): incorporate the merged documentation and verified presenter checks — GPT-6.2 Astra, medium (app). Tie the submission snapshot to the tested T30 revision.

## Ship

[docs/ship](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/docs/ship)

- [1af7e47](https://github.com/Suman-Rajak/Phone-Bridge/commit/1af7e47db7f7f3fa1d66caa2949287f65ea7029d) docs(ship): capture live pairing and sample slide control — GPT-6, high (app). Verify the live custom domain with separate browser contexts and redact pairing details. Capabilities — exec, image-input.

## Automate

[.github/workflows](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/.github/workflows) · [.agents/skills](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/.agents/skills) · [scripts/evidence.ts](https://github.com/Suman-Rajak/Phone-Bridge/tree/06468983784880bc399d85470ed84ba43fabcaf2/scripts/evidence.ts)

- [22349e3](https://github.com/Suman-Rajak/Phone-Bridge/commit/22349e35074a73dbfaaf6516c70319440cb22173) T04S: Repository Codex skills (#6) — gpt-6.2-sol, medium (app). Author focused workflows and verify them with repository fixtures. Capabilities — skill:skill-creator, skill:add-protocol-message, skill:vision-bench, skill:bug-fix, exec. [PR #6](https://github.com/Suman-Rajak/Phone-Bridge/pull/6).
- [ee4e462](https://github.com/Suman-Rajak/Phone-Bridge/commit/ee4e46236134db0b497c5d4b5b8427c5c473145c) T12: Gate CI on the official SmartDoc benchmark (#20) — GPT-6.2 Astra, high (app). Verified the regression threshold with a temporary hosted failure and a passing revert. Capabilities — github-actions, skill:vision-bench. [PR #20](https://github.com/Suman-Rajak/Phone-Bridge/pull/20).
- [4e11c0e](https://github.com/Suman-Rajak/Phone-Bridge/commit/4e11c0ea6ebdab3ed6bcecb3ef1ae5ac9128bb6a) T27: Automate measurements and publish the Codex evidence pack (#22) — GPT-6.2 Astra, high (app). Exercised real benchmarks, evidence generation, browser compatibility and packaging. Capabilities — scheduled-task, github-actions. [PR #22](https://github.com/Suman-Rajak/Phone-Bridge/pull/22).
- [6f346dc](https://github.com/Suman-Rajak/Phone-Bridge/commit/6f346dc3614591526867b34a9677df6e0c883192) ci(vision): retain the PR base for the baseline comparison — GPT-6, high (app). Follow the failed hosted comparison across nightly main updates. Capabilities — exec, github-actions, skill:bug-fix.

## GitHub reviews

No submitted Codex connector review found in the queried PRs.

GitHub reviews last checked on 2026-12-03.

Rebuild with `pnpm evidence --write 06468983784880bc399d85470ed84ba43fabcaf2`. Add `--github` to refresh submitted reviews.
