import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [device, width, height, colorScheme] of [
  ["laptop", 1440, 900, "light"],
  ["phone", 390, 844, "dark"],
] as const) {
  test("evidence snapshot renders on " + device, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme });
    await page.goto("/built-with-codex");
    await expect(
      page.getByRole("heading", { level: 1, name: "Built with Codex" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(8);
    await page.locator("summary").first().click();
    await expect(page.locator("details[open] a").first()).toHaveAttribute(
      "href",
      /github\.com\/Suman-Rajak\/Phone-Bridge\/commit\/[a-f0-9]{40}$/,
    );
    const issues = (await new AxeBuilder({ page }).analyze()).violations;
    expect(
      issues.filter((v) => v.impact === "serious" || v.impact === "critical"),
    ).toEqual([]);
    if (process.env.PLAYWRIGHT_EVIDENCE_DIR) {
      await mkdir(process.env.PLAYWRIGHT_EVIDENCE_DIR, { recursive: true });
      await page.screenshot({
        path: join(
          process.env.PLAYWRIGHT_EVIDENCE_DIR,
          "T27-" + device + ".png",
        ),
      });
    }
  });
}
