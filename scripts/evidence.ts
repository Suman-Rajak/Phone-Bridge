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
