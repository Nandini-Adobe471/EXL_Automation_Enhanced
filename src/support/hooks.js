const { Before, After, BeforeStep, AfterStep, BeforeAll, AfterAll, Status } = require('@cucumber/cucumber');
const { performLoginOnPage } = require('../common/auth');
const {
  launchSharedBrowser,
  openNewTab,
  closeSharedBrowser,
} = require('../common/browserManager');

// ─────────────────────────────────────────────────────────────────────────────
// SHARED SESSION SETUP
//  BeforeAll : launch one browser window, log in once on the first tab
//  Before    : open a NEW TAB in the same window (session shared — no re-login)
//  After     : on failure, attach a screenshot (flows into Allure); tab stays open
//  AfterAll  : close the whole browser after all scenarios finish
//
// @skip-login scenarios don't use the shared session, so a login failure here
// must not abort them — only authenticated scenarios fail fast (in Before).
// ─────────────────────────────────────────────────────────────────────────────

let sharedSessionLoginError = null;

BeforeAll(async function () {
  console.log('[Session] Launching shared browser...');
  try {
    const { page } = await launchSharedBrowser();
    // For unauthenticated-only runs (e.g. @skip-login features), set
    // SKIP_SHARED_LOGIN=true to open the browser without attempting login —
    // avoids a slow, unnecessary login and repeated auth attempts.
    if (process.env.SKIP_SHARED_LOGIN === 'true') {
      console.log('[Session] SKIP_SHARED_LOGIN=true — skipping login (unauthenticated run).');
      return;
    }
    await performLoginOnPage(page);
    console.log('[Session] Login complete. All subsequent tabs share this session.');
  } catch (error) {
    sharedSessionLoginError = error;
    console.error('[Session] BeforeAll login failed — authenticated scenarios will fail fast:', error.message);
  }
});

Before(async function (scenario) {
  const tags = scenario.pickle.tags.map((tag) => tag.name);
  if (sharedSessionLoginError && !tags.includes('@skip-login')) {
    throw new Error(`Shared session login failed during setup, cannot run authenticated scenario: ${sharedSessionLoginError.message}`);
  }

  // Live terminal output: which feature / scenario is starting
  const featureName = scenario.gherkinDocument?.feature?.name || 'Feature';
  console.log(`\n\x1b[1m\x1b[36m▶ FEATURE:\x1b[0m ${featureName}`);
  console.log(`\x1b[36m  SCENARIO:\x1b[0m ${scenario.pickle.name}`);

  const { page, browser, context } = await openNewTab();
  this.page = page;
  this.browser = browser;
  this.context = context;
});

// Live terminal output: print each step as it starts running
BeforeStep(function ({ pickleStep }) {
  console.log(`\x1b[90m    → ${pickleStep.text}\x1b[0m`);
});

// Live terminal output: mark each step's result as it finishes
AfterStep(function ({ pickleStep, result }) {
  const mark =
    result.status === Status.PASSED ? '\x1b[32m✓\x1b[0m'
      : result.status === Status.FAILED ? '\x1b[31m✗\x1b[0m'
        : `\x1b[33m${result.status}\x1b[0m`;
  console.log(`    ${mark} ${pickleStep.text}`);
});

After(async function (scenario) {
  const passed = scenario.result.status === Status.PASSED;
  const line = passed ? '\x1b[32m  ✓ SCENARIO PASSED\x1b[0m' : `\x1b[31m  ✗ SCENARIO ${String(scenario.result.status).toUpperCase()}\x1b[0m`;
  console.log(`${line}: ${scenario.pickle.name}`);

  if (scenario.result.status === Status.FAILED) {
    // Attach the failure reason + page URL as context (flows into both reports)
    const reason = scenario.result.message || 'No error message captured';
    try {
      this.attach(`URL: ${this.page ? this.page.url() : 'n/a'}\nReason: ${reason.split('\n')[0]}`, 'text/plain');
    } catch (_) { /* attach best-effort */ }

    if (this.page) {
      try {
        const screenshot = await this.page.screenshot({ fullPage: true });
        // Attaching flows into the cucumber JSON (detailed HTML report) and Allure
        this.attach(screenshot, 'image/png');
      } catch (error) {
        console.error('[Session] Error capturing screenshot:', error.message);
      }
    }
  }
});

AfterAll(async function () {
  console.log('[Session] All scenarios complete. Closing shared browser.');
  await closeSharedBrowser();
});
