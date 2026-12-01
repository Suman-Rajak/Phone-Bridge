import { writeFileSync, readFileSync } from "node:fs";
import { buildReport, renderMarkdown, repoUrl } from "./evidence-report.ts";
import { execFileSync } from "node:child_process";

const keys = [
  "Stage",
  "Surface",
  "Model",
  "Effort",
  "Why",
  "Capabilities",
  "Escalated-From",
] as const;

function ledger(revision: string) {
  const git = (...args: string[]) =>
    execFileSync("git", args, { encoding: "utf8" });
  const head = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    revision + "^{commit}",
  ).trim();
  const fields = keys.map(
    (key) => "%(trailers:key=Codex-" + key + ",valueonly,separator=%x2C)",
  );
  const format = ["%H", "%P", "%cs", "%s", ...fields].join("%x1f");
  const commits = git(
    "log",
    "--reverse",
    "--topo-order",
    "-z",
    "--format=" + format,
    head,
  )
    .split("\0")
    .filter(Boolean)
    .map((record) => {
      const [sha, parents, date, subject, ...values] = record.split("\x1f");
      const trailers = Object.fromEntries(
        keys.flatMap((key, i) => {
          const value = values[i]?.trim();
          return value ? [["Codex-" + key, value]] : [];
        }),
      );
      return {
        sha,
        parents: parents.split(" ").filter(Boolean),
        date,
        subject,
        trailers,
      };
    });
  return { head, commits };
}

if (process.argv[2] === "--json") {
  process.stdout.write(
    JSON.stringify(ledger(process.argv[3] ?? "HEAD"), null, 2) + "\n",
  );
} else if (process.argv[2] === "--write") {
  const revision =
    process.argv.slice(3).find((value: string) => value !== "--github") ??
    "HEAD";
  const source = ledger(revision);
  const dir = new URL("../docs/evidence/", import.meta.url);
  const snapshot = new URL("evidence.json", dir);
  const previous = JSON.parse(readFileSync(snapshot, "utf8"));
  let verifiedReviews: { number: number; url: string }[] =
    previous.verifiedReviews ?? [];
  let reviewsCheckedAt: string | null = previous.reviewsCheckedAt ?? null;
  if (process.argv.includes("--github")) {
    const raw = execFileSync(
      "gh",
      [
        "pr",
        "list",
        "--repo",
        repoUrl.split("github.com/")[1],
        "--state",
        "all",
        "--limit",
        "1000",
        "--json",
        "number,url,reviews",
      ],
      { encoding: "utf8" },
    );
    const prs = JSON.parse(raw) as {
      number: number;
      url: string;
      reviews: { author?: { login?: string } }[];
    }[];
    verifiedReviews = prs
      .filter((pr) =>
        pr.reviews.some((r) =>
          /^chatgpt-codex-connector(?:\[bot\])?$/.test(r.author?.login ?? ""),
        ),
      )
      .map(({ number, url }) => ({ number, url }));
    reviewsCheckedAt = new Date().toISOString().slice(0, 10);
  }
  const report = buildReport(source, verifiedReviews, reviewsCheckedAt);
  writeFileSync(snapshot, JSON.stringify(report, null, 2) + "\n");
  writeFileSync(new URL("EVIDENCE.md", dir), renderMarkdown(report));
  process.stdout.write("Wrote evidence for " + source.head + "\n");
} else {
  const trailers = execFileSync(
    "git",
    [
      "log",
      "--format=%(trailers:key=Codex-Stage,key=Codex-Surface,key=Codex-Model,key=Codex-Effort,key=Codex-Why,key=Codex-Capabilities,key=Codex-Escalated-From)",
    ],
    { encoding: "utf8" },
  ).trim();

  process.stdout.write(
    trailers ? `${trailers}\n` : "No Codex commit trailers found.\n",
  );
}
