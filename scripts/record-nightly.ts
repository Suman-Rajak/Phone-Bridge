import { readFileSync, writeFileSync } from "node:fs";
import { checkVisionScore } from "../bench/vision/regression.ts";
const [input, output] = process.argv.slice(2);
const score = JSON.parse(readFileSync(input, "utf8"));
const baseline = JSON.parse(
  readFileSync(new URL("../bench/baseline.json", import.meta.url), "utf8"),
);
// A failed download produces no score and must never become a zero measurement.
checkVisionScore(score, score);
let passed = true;
try {
  checkVisionScore(score, baseline);
} catch (error) {
  if (!(error instanceof Error) || !error.message.includes("fell more than"))
    throw error;
  passed = false;
}
const {
  GITHUB_SHA: revision,
  GITHUB_REPOSITORY: repo,
  GITHUB_RUN_ID: runId,
} = process.env;
if (!revision || !repo || !runId)
  throw new Error("Missing GitHub run metadata.");
writeFileSync(
  output,
  JSON.stringify(
    {
      date: new Date().toISOString().slice(0, 10),
      device: "GitHub-hosted Ubuntu runner",
      revision,
      run: `https://github.com/${repo}/actions/runs/${runId}`,
      ...score,
      baseline: baseline.meanIoU,
      tolerance: 0.02,
      passed,
    },
    null,
    2,
  ) + "\n",
);
