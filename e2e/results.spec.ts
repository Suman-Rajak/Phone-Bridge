import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { join } from "node:path";
import { buildResults } from "../scripts/results";
for (const [name, width, height, colorScheme] of [
  ["laptop", 1440, 900, "light"],
  ["phone", 390, 844, "dark"],
] as const) {
  test("results and measurement sources on " + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await page.getByRole("link", { name: "Results", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Performance results" }),
    ).toBeVisible();
    const rows = buildResults(process.cwd());
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(4);
    await expect(page.getByRole("article")).toHaveCount(rows.length);
    for (const row of rows) {
      await expect(
        page.getByRole("link", {
          name: "View source for " + row.name,
          exact: true,
        }),
      ).toHaveAttribute(
        "href",
        "https://github.com/Suman-Rajak/Phone-Bridge/blob/main/" + row.source,
      );
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const issues = (await new AxeBuilder({ page }).analyze()).violations;
    expect(
      issues.filter((v) => v.impact === "serious" || v.impact === "critical"),
    ).toEqual([]);
    const dir = process.env.PLAYWRIGHT_EVIDENCE_DIR;
    if (dir)
      await page.screenshot({
        path: join(dir, "results-" + name + ".png"),
        fullPage: true,
      });
  });
}
