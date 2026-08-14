const { expect } = require('@playwright/test');
const ENV = require('../config/env');
const logger = require('./logger');

/**
 * Reusable, page-agnostic UI actions shared by every step definition.
 * Keeps waits, assertions and screenshots consistent across the suite so
 * step files stay thin and only describe *what* to test, not *how*.
 */
const actions = {
  /** Navigate to a full URL or a path relative to ENV.URL, then settle. */
  async goto(page, urlOrPath) {
    const url = urlOrPath.startsWith('http')
      ? urlOrPath
      : `${ENV.URL}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
    await page.goto(url);
    await this.waitForIdle(page);
    logger.log(`Navigated to ${url}`);
  },

  /** Best-effort network-idle wait — never throws (SPAs may never go idle). */
  async waitForIdle(page, timeout = ENV.LONG) {
    await page.waitForLoadState('networkidle', { timeout }).catch(() => {});
  },

  /** Assert an element is visible and return the locator. */
  async expectVisible(page, selector, timeout = ENV.MEDIUM) {
    const locator = typeof selector === 'string' ? page.locator(selector) : selector;
    await expect(locator).toBeVisible({ timeout });
    return locator;
  },

  /** Click an element after it becomes actionable. */
  async click(page, selector, timeout = ENV.MEDIUM) {
    const locator = await this.expectVisible(page, selector, timeout);
    await locator.click();
    return locator;
  },

  /** Return trimmed text content of an element. */
  async getText(page, selector, timeout = ENV.MEDIUM) {
    const locator = await this.expectVisible(page, selector, timeout);
    return (await locator.textContent())?.trim() ?? '';
  },

  /** Return an attribute value of an element. */
  async getAttribute(page, selector, attr, timeout = ENV.MEDIUM) {
    const locator = await this.expectVisible(page, selector, timeout);
    return locator.getAttribute(attr);
  },

  /** Save a screenshot under screenshots/<name>.png. */
  async screenshot(page, name, fullPage = false) {
    const safe = name.replace(/[^a-z0-9-_]/gi, '_');
    await page.screenshot({ path: `screenshots/${safe}.png`, fullPage });
  },
};

module.exports = actions;
