import { readFile } from "node:fs/promises";
import { parseTrace, summarise } from "./metrics.ts";

/**
 * Report pointer jitter and latency from a trace saved by the laptop
 * presenter's "Record pointer trace" button (open the laptop with ?debug=1).
 * Jitter: hold the phone still for the 10 s recording. Latency: any motion.
 */
const path = process.argv[2];
if (!path) {
  process.stderr.write("Usage: pnpm bench:rt <pointer-trace.json>\n");
  process.exit(1);
}
try {
  const trace = parseTrace(JSON.parse(await readFile(path, "utf8")));
  process.stdout.write(JSON.stringify(summarise(trace), null, 2) + "\n");
} catch (error) {
  process.stderr.write(
    "Pointer benchmark could not run: " +
      (error instanceof Error ? error.message : String(error)) +
      "\n",
  );
  process.exit(1);
}
