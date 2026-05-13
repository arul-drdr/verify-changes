import { test, expect, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * MarsLite — Waiting Lists feature.
 *
 * The Nancy backend serves the same Razor view for every URL matching
 * /waitinglists/{providerId}/* (a catch-all route). The actual sub-page
 * content is rendered client-side by the AngularJS app boot-strapped in
 * Views/WaitingLists/Index.cshtml — ngRoute in HTML5 mode picks the
 * /, /config, /entries, /patientlists template based on the URL.
 *
 * That's why all four sub-routes share the same page title and the same
 * "We're currently loading…" placeholder while AngularJS settles. The
 * tests below wait for that placeholder to disappear before screenshotting
 * or running any assertion that depends on rendered content.
 */

const RUN_A11Y = process.env.RUN_A11Y === "true";
const PROVIDER_ID = "1"; // Seeded by MarsLite's DbSeeder — St Mary's Hospital

const subroutes = [
  {
    name: "root",
    path: `/waitinglists/${PROVIDER_ID}`,
    urlRe: /\/waitinglists\/1\/?$/,
  },
  {
    name: "config",
    path: `/waitinglists/${PROVIDER_ID}/config`,
    urlRe: /\/waitinglists\/1\/config$/,
  },
  {
    name: "entries",
    path: `/waitinglists/${PROVIDER_ID}/entries`,
    urlRe: /\/waitinglists\/1\/entries$/,
  },
  {
    name: "patientlists",
    path: `/waitinglists/${PROVIDER_ID}/patientlists`,
    urlRe: /\/waitinglists\/1\/patientlists$/,
  },
] as const;

async function waitForAngularView(page: Page) {
  // ng-view starts with a loading placeholder; once Angular renders the
  // template + XHRs resolve, the text is replaced. Web-first assertion
  // auto-retries until the placeholder is gone.
  await expect(page.getByText("We're currently loading")).toBeHidden({
    timeout: 15_000,
  });
}

for (const sr of subroutes) {
  test.describe(`MarsLite — Waiting Lists — ${sr.name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(sr.path, { waitUntil: "networkidle" });
      await waitForAngularView(page);
    });

    test("loads at correct URL and is authenticated", async ({ page }) => {
      // If auth state was lost, MarsLite redirects to /auth/login.
      await expect(page).not.toHaveURL(/\/auth\/login/);
      await expect(page).toHaveURL(sr.urlRe);
      await expect(page).toHaveTitle(/Waiting Lists/i);
    });

    test("screenshot baseline", async ({ page }) => {
      // The Entries sub-route renders date-relative values (Added date and
      // Days on List) computed against today's date in the seeder, so the
      // table will look different from one calendar day to the next.
      // Mask the whole table so the surrounding chrome is still verified.
      const mask = sr.name === "entries" ? [page.getByRole("table")] : [];

      await expect(page).toHaveScreenshot(
        `marslite-waitinglists-${sr.name}-full.png`,
        {
          fullPage: true,
          maxDiffPixels: 100,
          mask,
        },
      );
    });

    if (RUN_A11Y) {
      test("no critical accessibility violations", async ({ page }) => {
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa"])
          .analyze();

        const critical = results.violations.filter(
          (v) => v.impact === "critical",
        );

        expect(
          critical,
          `Critical accessibility violations on ${sr.path}:\n${critical
            .map(
              (v) =>
                `  • ${v.id}: ${v.help} (${v.nodes.length} node${v.nodes.length === 1 ? "" : "s"})`,
            )
            .join("\n")}`,
        ).toEqual([]);
      });
    }
  });
}
