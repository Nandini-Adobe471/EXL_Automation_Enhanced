# EXL Automation — Enhanced Framework Architecture

A Cucumber + Playwright (JavaScript) BDD framework, reorganised into clear layers
with locators and API logic separated from step definitions, and **Allure**
reporting wired in.

## Folder layout

```
EXL_Automation_Enhanced/
├── src/                         # All reusable framework code
│   ├── config/
│   │   └── env.js               # Single source of truth for URLs, creds, timeouts
│   ├── common/
│   │   ├── browserManager.js    # Browser/context/tab lifecycle (shared + unauth)
│   │   └── auth.js              # IMS login/logout flow (selectors live in locators/)
│   ├── locators/                # ONE file per page — no selectors in step files
│   │   ├── auth.locators.js
│   │   └── certificationPage.locators.js
│   ├── api/                     # External API layer
│   │   ├── endpoints.js         # URLs / match patterns (Coveo org, etc.)
│   │   └── coveo.service.js     # Capture + parse Coveo search responses
│   ├── utils/
│   │   ├── logger.js            # DEBUG_LOGS-gated logging
│   │   └── actions.js           # Reusable UI actions (goto/click/getText/expectVisible)
│   ├── support/
│   │   ├── hooks.js             # BeforeAll/Before/After/AfterAll (Allure screenshots)
│   │   ├── world.js             # Custom Cucumber World (typed shared context)
│   │   └── custom-formatter.js  # Plain-text run summary formatter
│   └── reporting/               # Legacy custom-HTML report generator scripts
│
├── tests/
│   ├── features/                # Gherkin .feature files
│   └── steps/                   # THIN step definitions → call common/locators/api/utils
│
├── allure-results/             # Raw Allure results (generated)
├── allure-report/              # Rendered Allure HTML (generated)
├── reports/                     # cucumber json/html + custom report (generated)
├── screenshots/                # Step screenshots (generated)
├── cucumber.json                # Profiles: default | single | sanity | regression
└── config.js                    # Back-compat shim → src/config/env.js
```

## Layer responsibilities

| Layer            | Owns                                            | Never does            |
|------------------|-------------------------------------------------|-----------------------|
| `tests/features` | *What* to test (business language)              | selectors, code       |
| `tests/steps`    | Glue: orchestrate actions & assertions          | hard-coded selectors  |
| `src/locators`   | CSS/XPath selectors + routes + expected values  | test logic            |
| `src/api`        | Endpoints, request/response capture & parsing   | UI selectors          |
| `src/common`     | Browser lifecycle, auth flows                   | page-specific logic   |
| `src/utils`      | Cross-cutting helpers (actions, logger)         | page-specific logic   |
| `src/support`    | Cucumber hooks, World, formatters               | test assertions       |

## Running

```bash
npm test                 # full suite (default profile), emits Allure results
npm run test:sanity      # @sanity smoke subset
npm run test:regression  # @regression (all tagged features)
npm run test:feature -- tests/features/certification-page.feature   # single feature
```

### Cross-browser

Choose the engine with the `BROWSER` env var, or use the per-browser scripts:

```bash
npm run test:edge        # Microsoft Edge   (installed browser, no download)
npm run test:chrome      # Google Chrome    (installed browser, no download)
npm run test:safari      # WebKit = Safari engine (needs: npm run install:browsers)
npm run test:all-browsers   # Edge → Firefox → WebKit in sequence
```

- `BROWSER`: `chromium` (default) | `chrome` | `msedge`/`edge` | `firefox` | `webkit`/`safari`
- `BROWSER_CHANNEL`: channel override for the chromium engine (`msedge`/`chrome`).
- Edge & Chrome drive the browser already installed on the machine — no Playwright
  download. Firefox / WebKit(Safari) need their binaries: `npm run install:browsers`.
- Real Safari runs only on macOS; on Windows/Linux `safari` uses Playwright's WebKit
  (the same engine that powers Safari).
- Pass a feature to any of them: `npm run test:edge -- tests/features/browse-extended.feature`
- Unauthenticated-only runs: prefix `SKIP_SHARED_LOGIN=true` to skip the login step.

### Reporting

```bash
npm run allure:serve     # build + open the Allure dashboard from allure-results
npm run allure:report    # generate allure-report/ then open it
```

The terminal also prints, live, the current **feature → scenario → step** and a
per-scenario PASS/FAIL line (via BeforeStep/AfterStep hooks), and cucumber prints a
final `N scenarios (X passed, Y failed)` summary.

## Tagging convention

- Every feature carries a feature-level `@regression` tag.
- A curated smoke subset also carries `@sanity`.
- `@skip-login` — scenario runs in an unauthenticated browser (no shared session).
- `@skip` — excluded from all profiles.

## Adding a new page (the pattern)

1. Create `src/locators/<page>.locators.js` — export selectors, route path, expected values.
2. (If it calls an API) add the endpoint to `src/api/endpoints.js` and a service in `src/api/`.
3. Write `tests/features/<page>.feature` with `@regression` (+ `@sanity` if smoke).
4. Write `tests/steps/<page>.js` — import the locators + `utils/actions`, keep steps thin.

See `certification-page` (UI) and `search-api-validation` (API) as reference implementations.
```
