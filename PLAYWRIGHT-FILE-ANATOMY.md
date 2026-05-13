# Playwright — Files Explained

Who creates which file in a Playwright project — npm, the scaffold, you, or the runtime — and which of them belong in git.

---

## The "fresh install" picture

If you ran this in an empty folder right now:
```bash
npm init -y
npm install -D @playwright/test
npx playwright install chromium
```

You'd have **only these files**:
```
DrDoctor.Playwright/
├── package.json                 ← npm created
├── package-lock.json            ← npm created
└── node_modules/                ← npm created
```

That's it. **No tests yet, no config, no folders.** Playwright is just a library you've installed.

---

## When you run `npm init playwright@latest`

This is the **alternative** init that scaffolds a config + a sample test. Most people use this for the first time. It adds:
```
├── playwright.config.ts         ← scaffold created
├── tests/
│   └── example.spec.ts          ← scaffold sample test
└── .gitignore                   ← scaffold adds entries
```

Total after a fresh init: **6 things** (3 npm + 3 scaffolded).

---

## What YOU write (the real work)

Everything below is human-authored:

| File | Why it exists |
|---|---|
| `tests/*.spec.ts` | Your test scenarios — you write one per page or feature |
| `auth.setup.ts` | Custom — your sign-in flow that runs once, saves session for other tests |
| `playwright.marslite.config.ts` | Extra config because you have multiple targets (MarsLite, real Mars, PatientPortal) — Playwright doesn't create these, you copy `playwright.config.ts` and tweak |
| `.env` | Your secrets (Auth0 credentials, patient IDs). Gitignored |
| `.gitignore` extras | You add `.auth/`, `.env`, etc. on top of the scaffold |

---

## What PLAYWRIGHT creates automatically when you run tests

These appear **the first time you run anything** — you never write them by hand, and **you should not commit them** (except snapshots — see below).

```
├── test-results/                 ← failure artefacts (screenshots, videos, traces)
├── playwright-report/            ← HTML report from the last test run
├── playwright/.cache/            ← Playwright's internal cache
├── .auth/                        ← saved session JSON from auth.setup.ts
│   └── staff.json
└── tests/
    └── waitinglists.spec.ts-snapshots/    ← BASELINE images
        └── overview-chromium-win32.png
```

### About the `*-snapshots/` folder

This is the only auto-generated thing that **does** get committed.

When you write:
```typescript
// inside tests/waitinglists.spec.ts
await expect(page).toHaveScreenshot('overview.png');
```

And run with `--update-snapshots` for the first time, Playwright creates:
```
tests/waitinglists.spec.ts-snapshots/overview-chromium-win32.png
```

The naming rule is mechanical:
- `<spec-file-name>.spec.ts-snapshots/` ← folder = spec filename + `-snapshots`
- `<your-name>-<browser>-<os>.png`     ← image = name you gave + browser + OS

This is what makes them work across machines — Windows and Linux versions live side-by-side because fonts/anti-aliasing render slightly differently.

**These ARE committed** so the whole team compares against the same reference images.

---

## So the full layout, labelled

```
DrDoctor.Playwright/
│
├── package.json                                    ← Playwright init
├── package-lock.json                               ← npm install
├── node_modules/                                   ← npm install        [gitignored]
│
├── playwright.config.ts                            ← Playwright init
├── playwright.marslite.config.ts                   ← YOU (copy of above, tweaked)
├── playwright.patientportal.config.ts              ← YOU (same idea)
│
├── auth.setup.ts                                   ← YOU
├── auth.patientportal.setup.ts                     ← YOU
├── .env                                            ← YOU                 [gitignored]
├── .gitignore                                      ← Playwright init + YOU edited
│
├── tests/                                          ← YOU put files here
│   ├── waitinglists.spec.ts                        ← YOU
│   ├── mars-waitinglists.spec.ts                   ← YOU
│   ├── patientportal.patientportal.spec.ts         ← YOU
│   │
│   └── waitinglists.spec.ts-snapshots/             ← Playwright creates, you COMMIT
│       └── overview-chromium-win32.png
│
├── .auth/                                          ← Playwright runtime  [gitignored]
│   └── staff.json
├── test-results/                                   ← Playwright runtime  [gitignored]
├── playwright-report/                              ← Playwright runtime  [gitignored]
└── playwright/.cache/                              ← Playwright runtime  [gitignored]
```

---

## If you were starting from scratch *today*, here's the exact order

```bash
# 1. Create an empty folder and go into it
mkdir my-playwright-tests
cd my-playwright-tests

# 2. Scaffold (creates package.json, config, sample test, .gitignore)
npm init playwright@latest
# Pick: TypeScript, tests folder name = 'tests', no GitHub Actions

# 3. Install the browser
npx playwright install chromium

# 4. Delete the scaffold sample test
rm tests/example.spec.ts

# 5. Write your first real test
# tests/home.spec.ts
echo 'import { test, expect } from "@playwright/test";

test("home loads", async ({ page }) => {
  await page.goto("http://localhost:5219/auth/login");
  await expect(page).toHaveScreenshot("login.png", { fullPage: true });
});' > tests/home.spec.ts

# 6. First run — creates the baseline
npx playwright test --update-snapshots
# → creates tests/home.spec.ts-snapshots/login-chromium-win32.png

# 7. Commit your spec + the snapshot
git add tests/ playwright.config.ts package.json package-lock.json .gitignore
git commit -m "Add login page snapshot test"
```

After that you've got 1 test + 1 baseline. Every subsequent test follows the same recipe.

---

## TL;DR — who creates what

| Category | Who | Commit? |
|---|---|---|
| `package.json`, `package-lock.json` | npm | ✓ |
| `playwright.config.ts` | scaffold | ✓ |
| `tests/*.spec.ts` | **you** | ✓ |
| `tests/*-snapshots/*.png` | Playwright (on `--update-snapshots`) | ✓ |
| `node_modules/` | npm | ✗ |
| `test-results/`, `playwright-report/`, `playwright/.cache/` | Playwright runtime | ✗ |
| `.auth/`, `.env` | you (runtime/secrets) | ✗ |

Everything in your `DrDoctor.Playwright/` folder fits into one of those rows.
