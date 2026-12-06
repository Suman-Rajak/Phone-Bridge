import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

/** Parse Cloudflare Pages `_headers` blocks: a path line, then indented headers. */
function parseHeaders(text: string) {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | undefined;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\s/.test(line)) {
      const [name, ...value] = line.trim().split(":");
      current?.set(name.toLowerCase(), value.join(":").trim());
    } else rules.set(line.trim(), (current = new Map()));
  }
  return rules;
}

test("the deployed site never sends pairing links as referrers", () => {
  const rules = parseHeaders(
    readFileSync(new URL("../public/_headers", import.meta.url), "utf8"),
  );
  const all = rules.get("/*");
  expect(all?.get("referrer-policy")).toBe("no-referrer");
  expect(all?.get("x-content-type-options")).toBe("nosniff");
  expect(all?.get("x-frame-options")).toBe("DENY");
  expect(rules.get("/assets/*")?.get("cache-control")).toContain("immutable");
});
