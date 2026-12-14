export const repoUrl = "https://github.com/Suman-Rajak/Phone-Bridge";

type Entry = {
  sha: string;
  date: string;
  subject: string;
  trailers: Record<string, string>;
};
const artifacts: Record<string, string[]> = {
  Understand: ["docs/understand", "docs/test/results/smartdoc.md"],
  Plan: ["docs/ROADMAP.md", "docs/design", "docs/plan"],
  Build: ["apps", "packages"],
  Test: ["e2e", "bench", "docs/test"],
  Review: ["docs/design/threat-model.md", "docs/review/security-review.md"],
  Document: [
    "README.md",
    "docs/user-guide.md",
    "docs/troubleshooting.md",
    "CONTRIBUTING.md",
    "docs/evidence/sessions",
  ],
  Ship: ["docs/ship/runbook.md", "docs/test/device-matrix.md"],
  Automate: [
    ".github/workflows",
    ".agents/skills",
    "scripts/evidence.ts",
    "scripts/capture-evidence.ts",
  ],
};

export function buildReport<T extends Entry>(
  source: { head: string; commits: T[] },
  verifiedReviews: { number: number; url: string }[],
  reviewsCheckedAt: string | null,
) {
  const stages = Object.entries(artifacts).map(([name, paths]) => {
    const entries = source.commits.filter(
      (c) => c.trailers["Codex-Stage"] === name,
    );
    return { name, paths, shas: entries.map((c) => c.sha) };
  });
  return { ...source, stages, verifiedReviews, reviewsCheckedAt };
}

export function renderMarkdown(report: ReturnType<typeof buildReport>) {
  const lines = [
    "# PhoneBridge Codex evidence",
    "",
    "[Submission check](sessions/T31.md) · [Screenshot index](screenshots/README.md) · [Production site](https://phonebridge.dpdns.org/)",
    "",
    `This snapshot covers ${report.commits.length} commits reachable from [${report.head.slice(0, 7)}](${repoUrl}/commit/${report.head}). Commit trailers supply the model, effort, reason, surface and capabilities below. [Full ledger](evidence.json) · [Session notes](sessions/) · [Screenshots](screenshots/) · [Original source comparison](audit-2026-11-29.md)`,
    "",
  ];
  lines.push(
    "[Live results](https://phonebridge.dpdns.org/results) · [Measurement sources](sessions/T27R.md) · [Weekly captures](sessions/T27E.md) · [Production screenshots](sessions/T31.md#hosted-verification)",
    "",
    "## Capabilities",
    "",
    "- Codex app and image input — [scanner preview](sessions/T08.md) and [live verification](sessions/T31.md#hosted-verification).",
    "- Repository skills and CLI app-server discovery — [three project skills](screenshots/codex/T31-skills.png), [skill checks](sessions/T04S.md) and [vision tuning](sessions/T39.md).",
    "- Codex scheduled task — [schedule and previous runs](screenshots/codex/T31-scheduled.png). The nightly review was paused in the December 14 capture. [Automation guide](../automate/automations.md)",
    "- GitHub Actions — [measurement history](screenshots/github/nightly.png) and [workflow runs](screenshots/github/actions.png).",
    "- GitHub review requests — [PR #18](" +
      repoUrl +
      "/pull/18#issuecomment-7463060640), [PR #31](" +
      repoUrl +
      "/pull/31#issuecomment-7651944198) and [PR #38](" +
      repoUrl +
      "/pull/38#issuecomment-7658708583). See [submitted reviews](#github-reviews) for connector responses.",
    "- The records do not establish IDE, cloud task or standalone `codex exec` use. The ledger preserves the original capability labels.",
    "",
    "See the [December 4 model and effort correction](sessions/T31.md#model-and-effort-correction) when reading the original commit trailers.",
    "",
    "The [pre-squash evidence snapshot](https://github.com/Suman-Rajak/Phone-Bridge/blob/1941c2b/docs/evidence/EVIDENCE.md) preserves the individual task commits. The [T26R session](sessions/T26R.md) links the redesign to its tests, screenshots and PR.",
    "",
  );
  for (const { name, paths, shas } of report.stages) {
    lines.push(
      "## " + name,
      "",
      paths
        .map((p) => `[${p}](${repoUrl}/tree/${report.head}/${p})`)
        .join(" · "),
      "",
    );
    for (const c of report.commits.filter((c) => shas.includes(c.sha))) {
      const t = c.trailers;
      const pr = c.subject.match(/\(#(\d+)\)$/)?.[1];
      lines.push(
        `- [${c.sha.slice(0, 7)}](${repoUrl}/commit/${c.sha}) ${c.subject} — ${t["Codex-Model"] ?? "model unrecorded"}, ${t["Codex-Effort"] ?? "effort unrecorded"} (${t["Codex-Surface"] ?? "surface unrecorded"}). ${t["Codex-Why"] ?? ""}` +
          (t["Codex-Capabilities"]
            ? " Capabilities — " + t["Codex-Capabilities"] + "."
            : "") +
          (pr ? ` [PR #${pr}](${repoUrl}/pull/${pr}).` : "") +
          (t["Codex-Escalated-From"]
            ? " Escalated from " + t["Codex-Escalated-From"] + "."
            : ""),
      );
    }
    if (!shas.length)
      lines.push("No commit in this revision carries this stage trailer.");
    lines.push("");
  }
  lines.push("## GitHub reviews", "");
  if (report.verifiedReviews.length)
    for (const pr of report.verifiedReviews)
      lines.push(`- [PR #${pr.number}](${pr.url})`);
  else
    lines.push(
      report.reviewsCheckedAt
        ? "No submitted Codex connector review found in the queried PRs."
        : "GitHub review data has not been collected.",
    );
  if (report.reviewsCheckedAt)
    lines.push(
      "",
      "GitHub reviews last checked on " + report.reviewsCheckedAt + ".",
    );
  lines.push(
    "",
    "Rebuild with `pnpm evidence --write " +
      report.head +
      "`. Add `--github` to refresh submitted reviews.",
  );
  return lines.join("\n") + "\n";
}
