import { expect, test } from "vitest";
import { buildReport, renderMarkdown } from "./evidence-report.ts";
test("retains untagged commits and separates submitted reviews from stage attribution", () => {
  const commit = {
    sha: "b".repeat(40),
    date: "2026-11-29",
    subject: "Build the package",
    trailers: {
      "Codex-Stage": "Build",
      "Codex-Model": "recorded model",
      "Codex-Effort": "high",
      "Codex-Why": "Measured on the official sample.",
      "Codex-Capabilities": "github-actions",
      "Codex-Escalated-From": "medium",
    },
  };
  const source = {
    head: commit.sha,
    commits: [
      commit,
      {
        ...commit,
        sha: "a".repeat(40),
        subject: "Initial instructions",
        trailers: {},
      },
    ],
  };
  const report = buildReport(
    source,
    [{ number: 9, url: "https://github.com/Suman-Rajak/Phone-Bridge/pull/9" }],
    "2026-11-29",
  );
  expect(report.stages).toHaveLength(8);
  expect(report.commits).toHaveLength(2);
  expect(report.stages.find((s) => s.name === "Build")?.shas).toEqual([
    commit.sha,
  ]);
  const md = renderMarkdown(report);
  for (const fragment of [
    "recorded model",
    "Measured on the official sample.",
    "github-actions",
    "Escalated from medium",
    "PR #9",
  ])
    expect(md).toContain(fragment);
});
