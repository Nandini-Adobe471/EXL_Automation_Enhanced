const { launchBrowser } = require('./browserManager');
const ENV = require('../config/env');
const L = require('../locators/auth.locators');

/**
 * Adobe IMS authentication helpers.
 * Locators live in src/locators/auth.locators.js; this module owns the flow.
 */

/**
 * Runs the Adobe IMS login flow on an already-loaded page.
 * Locator actions auto-wait for actionability, so no manual sleeps are needed.
 * Throws on failure so callers fail fast instead of proceeding unauthenticated.
 */
async function runLoginFlow(page, email, password) {
  // Open the sign-in page from the marquee CTA when present
  const signIn = page.locator(L.signInCta).first();
  if (await signIn.isVisible().catch(() => false)) {
    await signIn.click();
  }

  // Email step — wait for the field, fill, then Continue
  const emailInput = page.locator(L.emailInput).first();
  await emailInput.waitFor({ state: 'visible', timeout: ENV.LONG });
  await emailInput.fill(email);
  await page.getByRole(L.continueButton.role, { name: L.continueButton.name }).first().click();

  // Password step — wait for the field (it renders after Continue), fill, submit
  const passwordInput = page.locator(L.passwordInput).first();
  await passwordInput.waitFor({ state: 'visible', timeout: ENV.LONG });
  await passwordInput.fill(password);
  const pwContinue = page.locator(L.passwordContinueButton).first();
  if (await pwContinue.isVisible().catch(() => false)) {
    await pwContinue.click();
  } else {
    await page.getByRole(L.continueButton.role, { name: L.continueButton.name }).first().click();
  }

  await page.locator(L.profileIndicator).first().waitFor({ state: 'visible', timeout: ENV.LONG });
}

/**
 * Launches a new browser and logs in to Adobe Experience League.
 * @param {Object} world - Cucumber world (populated with page/browser/context if provided)
 */
async function performLogin(world, email = ENV.EMAIL, password = ENV.PASSWORD) {
  const { page, browser, context } = await launchBrowser();

  if (world) {
    world.page = page;
    world.browser = browser;
    world.context = context;
  }

  await runLoginFlow(page, email, password);
  return { page, browser, context };
}

/** Performs login on an already-open page (shared-session flow). */
async function performLoginOnPage(page, email = ENV.EMAIL, password = ENV.PASSWORD) {
  await runLoginFlow(page, email, password);
}

/** Performs logout from Adobe Experience League. */
async function performLogout(page) {
  if (!page) {
    throw new Error('Cannot logout: page object is not provided');
  }
  await page.goto(ENV.URL);
  await page.locator(L.profileButton).click();
  await page.locator(L.signOutLink).click();
}

module.exports = { performLogin, performLoginOnPage, performLogout };
