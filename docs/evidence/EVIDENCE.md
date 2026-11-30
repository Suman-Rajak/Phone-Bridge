# PhoneBridge Codex evidence

## Coverage

This audit covers every commit reachable from [7a17e32](https://github.com/Suman-Rajak/Phone-Bridge/commit/7a17e32b4950287a5f17e402cb5fb55199eaf242), including the foundation branch merged by PR #1. Of the 28 commits, 26 record all five required Codex fields: stage, surface, model, effort and reason. The initial commit contains the supplied roadmap and agent instructions. Its authoring tool is unknown. The other untagged commit is the GitHub merge of the attributed foundation commit. [Complete commit ledger](evidence.json) · [18f545c](https://github.com/Suman-Rajak/Phone-Bridge/commit/18f545c8865cae1812b376d9d1a6040223a13cf5) · [c5cda42](https://github.com/Suman-Rajak/Phone-Bridge/commit/c5cda42842b113bc106822e6b0481db6d077970a) · [242aad5](https://github.com/Suman-Rajak/Phone-Bridge/commit/242aad5cb9bbaf2baab0b52d2e181145c3d4b535)

A trailer records the attribution supplied by the committer. A task note can add the prompt, design decisions and verification results. A screenshot shows the interface, and a passing test shows behavior. Original edit records provide additional evidence of who produced source code. A Git diff or passing test alone cannot establish which tool wrote every line.

## Source comparison

On 2026-11-29 Codex checked the T17 page tracker against the workspace's local Codex edit record dated 2026-11-26 at 14:42:02 UTC. Formatting the recorded file content with the repository's Prettier and LF line endings reproduced the committed source byte for byte. Its SHA-256 is `c661f601c0f31bb734dcc9f193c46d688398b0919e00f32ec063ad6317054344`. This is a retrospective comparison for this specific file. The public hash lets a reader verify the Git copy. The private session record itself stays local. [Audited source](https://github.com/Suman-Rajak/Phone-Bridge/blob/7a17e32b4950287a5f17e402cb5fb55199eaf242/apps/web/src/live/page-tracker.ts) · [T17 session](sessions/T17.md)

## Lifecycle records

| Stage      | Evidence and status                                                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand | Capability research, synthetic corner error and the SmartDoc dataset access record. [Research](../understand/) · [T03 session](sessions/T03.md) · [PR #4](https://github.com/Suman-Rajak/Phone-Bridge/pull/4)                                              |
| Plan       | Product requirements, protocol and decision records. [Design](../design/) · [T04 session](sessions/T04.md) · [PR #5](https://github.com/Suman-Rajak/Phone-Bridge/pull/5)                                                                                   |
| Build      | Source diffs, task notes and UI captures. [Task sessions](sessions/) · [Screenshots](screenshots/) · [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16)                                                                                         |
| Test       | Unit and paired browser tests, measured results and regression reproductions. [E2E tests](../../e2e/) · [Measurements](../test/results/) · [Bug log](../test/bug-log.md) · [T16 hosted checks](https://github.com/Suman-Rajak/Phone-Bridge/pull/16/checks) |
| Review     | T16 records self-review in its PR. The dedicated security review and external Codex review integration are pending H6. [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16) · [Checkpoints](../plan/QUESTIONS.md)                                 |
| Document   | Setup instructions, protocol and task-specific evidence. [README](../../README.md) · [Protocol](../design/protocol.md) · [7a17e32](https://github.com/Suman-Rajak/Phone-Bridge/commit/7a17e32b4950287a5f17e402cb5fb55199eaf242)                            |
| Ship       | Merged PRs and a runnable local build. Production deploy and release evidence remain pending. [Setup](../../README.md) · [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16)                                                                     |
| Automate   | The GitHub Actions PR workflow and three repository skills. Scheduled runs remain a roadmap item. [CI workflow](../../.github/workflows/ci.yml) · [Skills exercise](sessions/T04S.md) · [PR #6](https://github.com/Suman-Rajak/Phone-Bridge/pull/6)        |

## Task index

The merged PRs give reviewers a code diff, the recorded model and effort, and hosted checks where available. Follow the task notes for the reasoning behind model choices and the measured outcomes.

| Task | Repository record                                                  | Git history                                                   |
| ---- | ------------------------------------------------------------------ | ------------------------------------------------------------- |
| T01  | [Session](sessions/T01.md)                                         | [PR #1](https://github.com/Suman-Rajak/Phone-Bridge/pull/1)   |
| T01D | [Session](sessions/T01D.md)                                        | [PR #2](https://github.com/Suman-Rajak/Phone-Bridge/pull/2)   |
| T02  | [Session](sessions/T02.md)                                         | [PR #3](https://github.com/Suman-Rajak/Phone-Bridge/pull/3)   |
| T03  | [Session](sessions/T03.md)                                         | [PR #4](https://github.com/Suman-Rajak/Phone-Bridge/pull/4)   |
| T04  | [Session](sessions/T04.md)                                         | [PR #5](https://github.com/Suman-Rajak/Phone-Bridge/pull/5)   |
| T04S | [Session](sessions/T04S.md)                                        | [PR #6](https://github.com/Suman-Rajak/Phone-Bridge/pull/6)   |
| T05  | [Session](sessions/T05.md)                                         | [PR #7](https://github.com/Suman-Rajak/Phone-Bridge/pull/7)   |
| T06  | [Session](sessions/T06.md)                                         | [PR #8](https://github.com/Suman-Rajak/Phone-Bridge/pull/8)   |
| T07  | [Device matrix](../test/device-matrix.md), physical checks pending | [PR #9](https://github.com/Suman-Rajak/Phone-Bridge/pull/9)   |
| T08  | [Session](sessions/T08.md)                                         | [PR #10](https://github.com/Suman-Rajak/Phone-Bridge/pull/10) |
| T09  | [Session](sessions/T09.md)                                         | [PR #11](https://github.com/Suman-Rajak/Phone-Bridge/pull/11) |
| T10  | [Session](sessions/T10.md)                                         | [PR #12](https://github.com/Suman-Rajak/Phone-Bridge/pull/12) |
| T11  | [Session](sessions/T11.md)                                         | [PR #13](https://github.com/Suman-Rajak/Phone-Bridge/pull/13) |
| T13  | [Session](sessions/T13.md)                                         | [PR #14](https://github.com/Suman-Rajak/Phone-Bridge/pull/14) |
| T14  | [Session](sessions/T14.md)                                         | [PR #15](https://github.com/Suman-Rajak/Phone-Bridge/pull/15) |
| T16  | [Session](sessions/T16.md)                                         | [PR #16](https://github.com/Suman-Rajak/Phone-Bridge/pull/16) |

## Work published on the task branch

Codex committed and pushed the two batches ending at [5a949c9](https://github.com/Suman-Rajak/Phone-Bridge/commit/5a949c9166aff890cf56a6b60f4fdf841a13ee71) and [7a17e32](https://github.com/Suman-Rajak/Phone-Bridge/commit/7a17e32b4950287a5f17e402cb5fb55199eaf242). Their trailers describe that work. The task notes below identify which original edits have corroboration and which were already present when Codex picked them up. The branch also carries test and screenshot evidence in [30d533e](https://github.com/Suman-Rajak/Phone-Bridge/commit/30d533ec08daf2e0f828939c99ea7dae9e1ace2c). The progress log lists these PRs as pending. [Progress](../plan/PROGRESS.md)

| Task                                  | Record                                                                          | Implementation commit                                                                                                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T06 pairing-screen addition           | [Timing and attribution](sessions/T06.md#later-addition-recorded-on-2026-11-29) | [f5352f6](https://github.com/Suman-Rajak/Phone-Bridge/commit/f5352f6994d4950ab1b0b586c89c6fdf86998ca9)                                                                                                          |
| T17 tracking and split view           | [Tracking session and later addition](sessions/T17.md)                          | [de2fd76](https://github.com/Suman-Rajak/Phone-Bridge/commit/de2fd76b8e6eff05befdeb6b99f5b3623b5d50e9) · [55ee32d](https://github.com/Suman-Rajak/Phone-Bridge/commit/55ee32d1624a36f3216192d7d76b757b61fbc724) |
| T18 Adaptive camera quality           | [Retrospective record](sessions/T18.md)                                         | [59d8688](https://github.com/Suman-Rajak/Phone-Bridge/commit/59d8688bd20a5e7acd8d40cd43c6d4d7043e7dd8)                                                                                                          |
| T19 PDF presenter and phone clicker   | [Retrospective record](sessions/T19.md)                                         | [de2fd76](https://github.com/Suman-Rajak/Phone-Bridge/commit/de2fd76b8e6eff05befdeb6b99f5b3623b5d50e9)                                                                                                          |
| T20 Sensor pipeline and laser pointer | [Retrospective record](sessions/T20.md)                                         | [9b85ce2](https://github.com/Suman-Rajak/Phone-Bridge/commit/9b85ce2030683dc0cedc6be7ddf93c6ab8251cc0)                                                                                                          |
| T23 Image clipboard                   | [Retrospective record](sessions/T23.md)                                         | [2728d9d](https://github.com/Suman-Rajak/Phone-Bridge/commit/2728d9df3fafd4a988f0c20899ffb1f12ff8ca0b)                                                                                                          |
| T26 Guided demo and landing page      | [Retrospective record](sessions/T26.md)                                         | [18a2f82](https://github.com/Suman-Rajak/Phone-Bridge/commit/18a2f82ad7bf8044a2e7cb1fec3b2b1df97af380)                                                                                                          |

## Capabilities and verification

The recorded implementation sessions use the Codex app. Their notes and trailers identify shell execution, image inspection, repository skills and GitHub Actions. T04S also records CLI app-server skill discovery. Separate IDE, cloud-task, scheduled-task and non-interactive `codex exec` implementation sessions remain unverified in this snapshot. The ledger preserves each recorded model, reasoning effort and rationale alongside its SHA. [Skills session](sessions/T04S.md) · [UI verification](sessions/T08.md) · [Ledger](evidence.json)

To reproduce the ledger from a checkout containing this revision, run:

```sh
node scripts/evidence.ts --json 7a17e32b4950287a5f17e402cb5fb55199eaf242
```

Compare the JSON with the committed snapshot. Use `git show <sha>` for the diff and trailers of any entry. To include newer commits, run `pnpm evidence --json HEAD`. For future tasks, record the original Codex session's prompt, model, effort and authored paths when the edits are made, then link the exact commit, PR and verification run from the session note.
