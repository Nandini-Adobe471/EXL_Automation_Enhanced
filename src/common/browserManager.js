const { chromium, firefox, webkit } = require('@playwright/test');
const ENV = require('../config/env');

/**
 * Central browser lifecycle manager.
 *
 * Cross-browser: set BROWSER (env) to choose the engine —
 *   chromium (default) | chrome | msedge/edge | firefox | webkit/safari
 * BROWSER_CHANNEL overrides the channel for the chromium engine.
 *
 * Three flows are supported:
 *   1. Standalone   — launchBrowser(): brand-new browser+context+page.
 *   2. Shared auth  — launchSharedBrowser() once, then openNewTab() per scenario
 *                     (session/cookies shared across tabs, login runs once).
 *   3. Shared unauth— launchUnauthBrowser() / openUnauthTab() for @skip-login flows.
 */

// Authenticated shared instance
let sharedBrowser = null;
let sharedContext = null;

// Unauthenticated shared instance
let unauthBrowser = null;
let unauthContext = null;

/**
 * Resolve the Playwright browser engine + channel from ENV.BROWSER.
 * Note: real Safari runs only on macOS; on other OSes 'safari'/'webkit' uses
 * Playwright's WebKit engine (same rendering engine as Safari).
 */
function resolveEngine() {
  const b = (ENV.BROWSER || 'chromium').toLowerCase();
  if (b === 'firefox') return { type: firefox, channel: '', name: 'firefox' };
  if (b === 'webkit' || b === 'safari') return { type: webkit, channel: '', name: 'webkit (Safari engine)' };

  // chromium family (chromium / chrome / msedge / edge)
  let channel = ENV.BROWSER_CHANNEL || '';
  if (b === 'msedge' || b === 'edge') channel = 'msedge';
  else if (b === 'chrome') channel = 'chrome';
  return { type: chromium, channel, name: channel || 'chromium' };
}

function launchOptions() {
  const { channel } = resolveEngine();
  const opts = { headless: ENV.HEADLESS };
  if (channel) opts.channel = channel;
  return opts;
}

/** Launch the resolved engine with the standard options. */
async function launchEngine() {
  const { type, name } = resolveEngine();
  console.log(`[Browser] Launching engine: ${name}${ENV.HEADLESS ? ' (headless)' : ''}`);
  return type.launch(launchOptions());
}

/** Standalone: opens a brand-new browser + context + page on the base URL. */
async function launchBrowser() {
  const browser = await launchEngine();
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(ENV.URL);
  return { page, browser, context };
}

/** Shared STEP 1 — call once (BeforeAll). Opens the login tab. */
async function launchSharedBrowser() {
  sharedBrowser = await launchEngine();
  sharedContext = await sharedBrowser.newContext();
  const page = await sharedContext.newPage();
  await page.goto(ENV.URL);
  return { page, browser: sharedBrowser, context: sharedContext };
}

/** Shared STEP 2 — call per scenario (Before). Opens a new tab, session inherited. */
async function openNewTab() {
  if (!sharedContext) {
    throw new Error('[BrowserManager] sharedContext not initialized. Call launchSharedBrowser() first.');
  }
  const page = await sharedContext.newPage();
  await page.goto(ENV.URL);
  return { page, browser: sharedBrowser, context: sharedContext };
}

/** Close the shared authenticated browser (AfterAll). */
async function closeSharedBrowser() {
  try {
    if (sharedBrowser && sharedBrowser.isConnected()) {
      await sharedBrowser.close();
    }
  } catch (e) {
    console.error('Error closing shared browser:', e.message);
  } finally {
    sharedBrowser = null;
    sharedContext = null;
  }
}

async function closeBrowser(browser) {
  if (browser) {
    await browser.close();
  }
}

/** Unauth STEP 1 — launch an unauthenticated shared browser (no login). */
async function launchUnauthBrowser() {
  unauthBrowser = await launchEngine();
  unauthContext = await unauthBrowser.newContext();
  const page = await unauthContext.newPage();
  return { page, browser: unauthBrowser, context: unauthContext };
}

/** Unauth STEP 2 — open a new unauthenticated tab (auto-launches if needed). */
async function openUnauthTab(url) {
  if (!unauthContext) {
    await launchUnauthBrowser();
  }
  const page = await unauthContext.newPage();
  if (url) {
    await page.goto(url);
  }
  return { page, browser: unauthBrowser, context: unauthContext };
}

/** Close the unauthenticated shared browser. */
async function closeUnauthBrowser() {
  try {
    if (unauthBrowser && unauthBrowser.isConnected()) {
      await unauthBrowser.close();
    }
  } catch (e) {
    console.error('Error closing unauth browser:', e.message);
  } finally {
    unauthBrowser = null;
    unauthContext = null;
  }
}

module.exports = {
  launchBrowser,
  closeBrowser,
  launchSharedBrowser,
  openNewTab,
  closeSharedBrowser,
  launchUnauthBrowser,
  openUnauthTab,
  closeUnauthBrowser,
};
