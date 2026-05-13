# Playwright — Getting Started

A beginner's walk-through. No prior Playwright knowledge needed.

---

## The mental model (read this first)

Playwright is a **robot that drives a real browser**. You write code that says "go to this URL, click that, take a photo". You run the code, the browser does the thing, you get a result.

**Visual testing** = take a photo once → save it as the "baseline" → next time, take another photo → compare. If pixels differ, the test fails and you see a side-by-side diff in a web report.

That's the entire thing. Three commands matter: run tests, update baselines, show report.

---

## Step 1 — Install (once per machine)

**1a. Install Node.js 18+**

[nodejs.org](https://nodejs.org) → LTS. Verify in a new terminal:
```bash
node -v          # should print v18 or higher
npm -v
```

**1b. Install Playwright in your project folder**
```bash
cd DrDoctor.Playwright/DrDoctor.Playwright
npm install                            # installs Playwright from package.json
npx playwright install chromium        # downloads the Chromium browser binary
```

That's it. You're done with setup.

---

## Step 2 — Your first test (5 minutes)

Make sure **PatientPortalLite is running** in another terminal:
```bash
cd PatientPortalLite/src/PatientPortalLite.Web
dotnet run                             # listens on http://localhost:5219
```

Create `tests/my-first.spec.ts`:
```typescript
import { test, expect } from '@playwright/test';

test('login page loads', async ({ page }) => {
  await page.goto('http://localhost:5219/auth/login');
  await expect(page).toHaveTitle(/Patient Portal/);
});
```

Run it:
```bash
npx playwright test tests/my-first.spec.ts
```

Output:
```
Running 1 test
  ✓ login page loads (1.2s)
  1 passed
```

You just drove a real Chromium browser, navigated to a URL, and asserted the page title.

---

## Step 3 — Take a screenshot

```typescript
test('home page screenshot', async ({ page }) => {
  await page.goto('http://localhost:5219/auth/login');
  await page.screenshot({ path: 'home.png', fullPage: true });
});
```

After running, you'll find `home.png` in your project folder. **This isn't testing — it's just saving a picture.**

---

## Step 4 — Visual comparison (the useful bit)

Change `screenshot` → `toHaveScreenshot`:
```typescript
test('home looks the same as last time', async ({ page }) => {
  await page.goto('http://localhost:5219/auth/login');
  await expect(page).toHaveScreenshot('home.png', { fullPage: true });
});
```

**First run** — no baseline exists yet, the test fails:
```bash
npx playwright test
# ✗ home looks the same as last time
#   Error: A snapshot doesn't exist. Writing actual.
```

**Create the baseline:**
```bash
npx playwright test --update-snapshots
# ✓ home looks the same as last time   ← baseline saved
```

A folder appears next to your spec: `my-first.spec.ts-snapshots/home.png`. **That's your reference image.**

**Next runs** without `--update-snapshots` — Playwright compares the new screenshot to the saved one:
- Pixels match → ✓ pass
- Pixels differ → ✗ fail + a diff is generated

---

## Step 5 — When you change the UI on purpose

```bash
# 1. Make your CSS / HTML change
# 2. Run tests — they'll fail because the screenshot is different now
npx playwright test

# 3. Look at the diff to make sure it changed the way you wanted
npx playwright show-report

# 4. If you're happy, accept the new look as the new baseline:
npx playwright test --update-snapshots
```

This is **the whole workflow**: change → fail → review → accept.

---

## Step 6 — The HTML report

After any test run:
```bash
npx playwright show-report
```

Opens a browser with:
- ✓/✗ per test
- For failures: **Expected**, **Actual**, **Diff** images side by side
- The exact steps Playwright took (traces, console logs, network)

This is where you'll spend most of your time.

---

## What's in your `DrDoctor.Playwright/` folder

| File | What it does |
|---|---|
| `package.json` | Lists dependencies + the `npm run …` shortcuts |
| `playwright.config.ts` | Settings for the **real Mars** target (auth, base URL, browsers) |
| `playwright.marslite.config.ts` | Same idea, for **MarsLite** |
| `playwright.patientportal.config.ts` | Same idea, for **PatientPortalLite** |
| `auth.setup.ts` | Special test that runs *first*, signs in via Auth0, saves the session to `.auth/staff.json`. All later tests reuse that session — no need to log in every test. |
| `tests/*.spec.ts` | Your actual tests |
| `tests/*-snapshots/` | Baseline screenshots (saved when you run with `--update-snapshots`) |

The `--config` flag tells Playwright which config to use:
```bash
npx playwright test --config playwright.marslite.config.ts
```

Your `package.json` already has shortcuts so you don't have to type that:
```bash
npm run test:marslite          # tests against MarsLite
npm run test:pp                # tests against PatientPortalLite
npm run test:mars              # tests against real Mars (needs Auth0 creds in .env)
```

---

## Step 7 — Capturing all pages of an app

For MarsLite, that's: dashboard, waiting lists overview/config/entries/patient lists, login page. Write one test per page:

```typescript
import { test, expect } from '@playwright/test';

const pages = [
  { name: 'dashboard',     path: '/' },
  { name: 'waiting-lists', path: '/waitinglists/1' },
  { name: 'config',        path: '/waitinglists/1/config' },
  { name: 'entries',       path: '/waitinglists/1/entries' },
  { name: 'patientlists',  path: '/waitinglists/1/patientlists' },
];

for (const p of pages) {
  test(`${p.name} screenshot`, async ({ page }) => {
    await page.goto(p.path);
    await page.waitForLoadState('networkidle');           // wait for AngularJS to finish
    await expect(page).toHaveScreenshot(`${p.name}.png`, { fullPage: true });
  });
}
```

One file → five baselines → five comparisons per run. This is exactly the pattern `tests/waitinglists.spec.ts` already uses.

---

## Cheatsheet (the only commands you actually need)

```bash
# Run all tests
npx playwright test

# Run one file
npx playwright test tests/waitinglists.spec.ts

# Run one test by name
npx playwright test -g "config"

# UI mode — watch tests run live, easiest for debugging
npx playwright test --ui

# Create or accept new baselines
npx playwright test --update-snapshots

# Open the last HTML report
npx playwright show-report
```

---

## When something goes wrong

| Symptom | Likely cause | Fix |
|---|---|---|
| `Error: connect ECONNREFUSED 127.0.0.1:5219` | App isn't running | `dotnet run` it first |
| `A snapshot doesn't exist` | First time running this test | `--update-snapshots` to create it |
| Test fails with tiny pixel diffs | Anti-aliasing / fonts | Increase `maxDiffPixelRatio` in config, or accept the new baseline |
| `Test timeout exceeded` | Page slow to load | Add `await page.waitForLoadState('networkidle')` after `goto` |
| Auth keeps re-running every test | `.auth/staff.json` got deleted | Run `npm run auth` once to re-create it |

---

## Recommended next thing to try

1. Start PatientPortalLite (`dotnet run` in its folder)
2. In `DrDoctor.Playwright/DrDoctor.Playwright`:
   ```bash
   npm run test:pp -- --ui
   ```
3. The Playwright UI opens. Click the play button next to a test. Watch the browser do its thing.

Once that clicks, everything else is variations on the same pattern.
