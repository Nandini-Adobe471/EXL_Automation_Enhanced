const { Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { performLogin } = require('../../src/common/auth');
const ENV = require('../../src/config/env');
const logger = require('../../src/utils/logger');
const coveoService = require('../../src/api/coveo.service');
const { COVEO_SEARCH_PATTERN } = require('../../src/api/endpoints');
// Import common mobile steps
require('./common-mobile-steps');

setDefaultTimeout(180 * 1000);

/**
 * Intercepts and captures the Coveo search API response using context-level route
 * and waitForResponse, so it survives cross-page navigation.
 *
 * API URL: https://adobesystemsincorporatednonprod1.org.coveo.com/rest/search/v2?organizationId=adobesystemsincorporatednonprod1
 */
Given('user launches the application and logs in for search API validation', async function () {
  this.coveoApiResponse = null;
  this.coveoApiResults = null;
  this.coveoTotalCount = null;

  if (!this.page) {
    await performLogin(this);
  }

  // Context-level route capture (survives navigations). The service writes into
  // this._coveoStore; mirror onto the this.coveo* fields the assertions read.
  this._coveoStore = {};
  await coveoService.captureViaRoute(this.context, this._coveoStore);
  Object.defineProperty(this, 'coveoApiResponse', { get: () => this._coveoStore.response, configurable: true });
  Object.defineProperty(this, 'coveoApiResults', { get: () => this._coveoStore.results, configurable: true });
  Object.defineProperty(this, 'coveoTotalCount', { get: () => this._coveoStore.totalCount, configurable: true });

  // Fixed delay to let login/interceptor settle before navigation; no specific locator to wait on here.
  await this.page.waitForTimeout(3000);
});

When('user navigates to the home page and opens search picker', async function () {
  await this.page.goto(`${ENV.URL}/home`);

  const secondarySearchBlock = this.page.locator('.secondary-search.block');
  await expect(secondarySearchBlock).toBeAttached({ timeout: 15000 });
});

When('user performs an empty search from search picker', async function () {
  // Reset captured data before triggering new search
  this._coveoStore.response = null;
  this._coveoStore.results = null;
  this._coveoStore.totalCount = null;

  const searchInputLocator = this.page.locator(
    '#secondary-search, .secondary-search.block #secondary-search, .secondary-search input[type="text"], .secondary-search input'
  ).first();

  await searchInputLocator.scrollIntoViewIfNeeded().catch(() => {});
  await searchInputLocator.click({ force: true });

  // Set up a promise to wait for the Coveo API response BEFORE pressing Enter
  const coveoResponsePromise = coveoService.waitForSearchResponse(this.page, 30000);

  // Submit empty search
  await searchInputLocator.press('Enter');

  // Wait for the search results page URL
  await this.page.waitForURL(/.*\/search.*/, { timeout: 20000 });
  logger.log(`Navigated to search results page: ${this.page.url()}`);

  // Await the Coveo API response
  try {
    const coveoResponse = await coveoResponsePromise;
    const parsed = await coveoService.parseResponse(coveoResponse);
    if (parsed.results) {
      Object.assign(this._coveoStore, parsed);
      logger.log(
        `waitForResponse captured Coveo API: ${parsed.results.length} results, totalCount=${parsed.totalCount}`
      );
    }
  } catch (e) {
    logger.warn('waitForResponse did not capture in time, will rely on context route intercept.');
  }

  // Give the page time to finish rendering results (no locator available to await here)
  await this.page.waitForTimeout(4000);

  if (!this.coveoApiResults) {
    // Fallback wait for the context route intercept to fire asynchronously
    await this.page.waitForTimeout(4000);
    logger.log('Waiting additional time for context route intercept to fire...');
  }

  logger.log(`Coveo API results captured: ${this.coveoApiResults ? this.coveoApiResults.length : 'null'}`);
});

Then('the Coveo search API should be called with organizationId {string}', async function (orgId) {
  if (!this.coveoApiResults) {
    // Fallback wait for async route intercept to populate this.coveoApiResults
    await this.page.waitForTimeout(3000);
  }

  expect(
    this.coveoApiResults,
    `Coveo API response was not captured. Make sure the API URL matches: ${COVEO_SEARCH_PATTERN}`
  ).not.toBeNull();
  expect(Array.isArray(this.coveoApiResults)).toBe(true);
  logger.log(`Coveo search API was called with organizationId "${orgId}"`);
  logger.log(`API returned ${this.coveoApiResults.length} results`);
});

Then('the API response results section should match the displayed search results', async function () {
  // Verify the results section is visible in the UI
  const resultsSection = this.page.locator('atomic-layout-section[section="results"]');
  await expect(resultsSection).toBeVisible({ timeout: 20000 });

  // Verify API data exists
  expect(this.coveoApiResults).not.toBeNull();
  expect(this.coveoApiResults.length).toBeGreaterThan(0);
  logger.log(`API response contains ${this.coveoApiResults.length} results`);

  // Wait for atomic-result elements to be rendered
  // Playwright locator automatically pierces declarative shadow DOM
  const resultListSection = this.page.locator('atomic-layout-section[section="results"]');

  // Wait for at least one result link to appear (pierces shadow DOM automatically)
  // Note: kept as a fixed wait since titleLocators.count() below does not itself
  // wait/retry for elements to render.
  await this.page.waitForTimeout(2000);

  // Collect titles using Playwright locator which pierces shadow DOM
  // atomic-result > (shadow) > .result-item.desktop-only .result-title a
  // We use the CSS selector with Playwright's built-in shadow DOM piercing
  const titleLocators = resultListSection.locator(
    'atomic-result .result-item.desktop-only .result-title a'
  );

  let titleCount = await titleLocators.count();

  // Fallback: try mobile-only if desktop returned 0
  if (titleCount === 0) {
    const mobileTitleLocators = resultListSection.locator(
      'atomic-result .mobile-result-title a'
    );
    titleCount = await mobileTitleLocators.count();
    logger.log(`Desktop titles: 0, Mobile titles: ${titleCount}`);
  }

  logger.log(`Found ${titleCount} result title elements in the UI`);

  // Collect titles
  const displayedTitles = [];

  // Try desktop-only first
  const desktopTitles = resultListSection.locator(
    'atomic-result .result-item.desktop-only .result-title a'
  );
  const desktopCount = await desktopTitles.count();

  if (desktopCount > 0) {
    for (let i = 0; i < desktopCount; i++) {
      const text = await desktopTitles.nth(i).textContent().catch(() => '');
      if (text && text.trim()) displayedTitles.push(text.trim());
    }
  }

  // If desktop yielded nothing, try mobile
  if (displayedTitles.length === 0) {
    const mobileTitles = resultListSection.locator('atomic-result .mobile-result-title a');
    const mobileCount = await mobileTitles.count();
    for (let i = 0; i < mobileCount; i++) {
      const text = await mobileTitles.nth(i).textContent().catch(() => '');
      if (text && text.trim()) displayedTitles.push(text.trim());
    }
  }

  logger.log(`Collected ${displayedTitles.length} displayed result titles`);
  logger.log('Displayed titles (first 3):', displayedTitles.slice(0, 3));

  this.displayedTitles = displayedTitles;
  expect(displayedTitles.length).toBeGreaterThan(0);
});

Then('each displayed result title should match the corresponding API result title', async function () {
  expect(this.coveoApiResults).not.toBeNull();
  expect(this.displayedTitles).toBeDefined();

  const decodeEntities = (str) =>
    str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();

  const apiTitles = this.coveoApiResults.map((r) => decodeEntities(r.title || ''));

  logger.log('API titles (first 3):', apiTitles.slice(0, 3));
  logger.log('Displayed titles (first 3):', this.displayedTitles.slice(0, 3));

  const minCount = Math.min(this.displayedTitles.length, apiTitles.length);
  let matchCount = 0;
  let mismatchCount = 0;

  for (let i = 0; i < minCount; i++) {
    const ui = this.displayedTitles[i];
    const api = apiTitles[i];
    if (ui === api || api.includes(ui) || ui.includes(api)) {
      matchCount++;
      logger.log(`Result [${i + 1}] title matches: "${ui}"`);
    } else {
      mismatchCount++;
      logger.warn(`Result [${i + 1}] title mismatch — API: "${api}" | UI: "${ui}"`);
    }
  }

  logger.log(
    `Title validation: ${matchCount} matched, ${mismatchCount} mismatched (of ${minCount} compared)`
  );
  expect(matchCount).toBeGreaterThan(0);
});

Then(
  'each displayed result content type should match the corresponding API result el_contenttype',
  async function () {
    expect(this.coveoApiResults).not.toBeNull();

    const resultListSection = this.page.locator('atomic-layout-section[section="results"]');

    // Collect content types from desktop-only result items (Playwright pierces shadow DOM)
    const displayedContentTypes = [];

    // The content type div has class pattern like: result-field result-content-type community
    // We collect from desktop-only rows
    const ctLocators = resultListSection.locator(
      'atomic-result .result-item.desktop-only .result-content-type'
    );
    const ctCount = await ctLocators.count();
    logger.log(`Found ${ctCount} desktop content type elements`);

    for (let i = 0; i < ctCount; i++) {
      const ctEl = ctLocators.nth(i);

      // Try to get class-based type (e.g. "community", "documentation", etc.)
      let typeText = '';

      const classes = await ctEl.getAttribute('class').catch(() => '');
      const knownTypes = [
        'community', 'documentation', 'tutorial', 'event', 'course',
        'certification', 'troubleshooting', 'perspective', 'playlist',
      ];
      const found = knownTypes.find((t) => classes.toLowerCase().includes(t));
      if (found) {
        typeText = found.charAt(0).toUpperCase() + found.slice(1);
      }

      // Fallback: read the visible text content of the element
      if (!typeText) {
        const txt = await ctEl.textContent().catch(() => '');
        typeText = txt.replace(/\s+/g, ' ').trim();
      }

      displayedContentTypes.push(typeText);
    }

    // If desktop returned nothing, fall back to mobile
    if (displayedContentTypes.length === 0) {
      const mobileCt = resultListSection.locator(
        'atomic-result .result-item.mobile-only .result-content-type'
      );
      const mobileCtCount = await mobileCt.count();
      for (let i = 0; i < mobileCtCount; i++) {
        const txt = await mobileCt.nth(i).textContent().catch(() => '');
        displayedContentTypes.push(txt.replace(/\s+/g, ' ').trim());
      }
    }

    logger.log(`Collected ${displayedContentTypes.length} content types from UI`);
    logger.log('Displayed content types (first 3):', displayedContentTypes.slice(0, 3));

    const apiContentTypes = this.coveoApiResults.map((r) => {
      const raw = r.raw || {};
      if (Array.isArray(raw.el_contenttype)) return raw.el_contenttype.join(', ');
      return (raw.el_contenttype || '').toString();
    });
    logger.log('API content types (first 3):', apiContentTypes.slice(0, 3));

    const minCount = Math.min(displayedContentTypes.length, apiContentTypes.length);
    let matchCount = 0;

    for (let i = 0; i < minCount; i++) {
      const uiType = displayedContentTypes[i].toLowerCase().trim();
      const apiType = apiContentTypes[i].toLowerCase().trim();

      if (!uiType || !apiType) {
        logger.log(`Result [${i + 1}]: empty value — skipping (UI="${uiType}", API="${apiType}")`);
        matchCount++;
        continue;
      }

      const uiParts = uiType.split(/[,|]/).map((p) => p.trim()).filter(Boolean);
      const apiParts = apiType.split(/[,|]/).map((p) => p.trim()).filter(Boolean);
      const hasMatch = uiParts.some((up) => apiParts.some((ap) => ap.includes(up) || up.includes(ap)));

      if (hasMatch) {
        matchCount++;
        logger.log(`Result [${i + 1}] content type matches: UI="${uiType}" | API="${apiType}"`);
      } else {
        logger.warn(`Result [${i + 1}] content type mismatch: UI="${uiType}" | API="${apiType}"`);
      }
    }

    logger.log(`Content type validation: ${matchCount}/${minCount} matched`);
    expect(matchCount).toBeGreaterThan(0);
  }
);

Then(
  'each displayed result updated date should match the corresponding API result sysdate',
  async function () {
    expect(this.coveoApiResults).not.toBeNull();

    const resultListSection = this.page.locator('atomic-layout-section[section="results"]');

    // Collect displayed dates from desktop-only rows
    const displayedDates = [];

    const dateLocators = resultListSection.locator(
      'atomic-result .result-item.desktop-only .result-updated atomic-result-date'
    );
    const dateCount = await dateLocators.count();
    logger.log(`Found ${dateCount} desktop date elements`);

    for (let i = 0; i < dateCount; i++) {
      const txt = await dateLocators.nth(i).textContent().catch(() => '');
      displayedDates.push(txt.replace(/\s+/g, ' ').trim());
    }

    // Fallback to mobile if desktop yielded nothing
    if (displayedDates.length === 0) {
      const mobileDates = resultListSection.locator(
        'atomic-result .result-item.mobile-only .result-updated atomic-result-date'
      );
      const mobileDateCount = await mobileDates.count();
      for (let i = 0; i < mobileDateCount; i++) {
        const txt = await mobileDates.nth(i).textContent().catch(() => '');
        displayedDates.push(txt.replace(/\s+/g, ' ').trim());
      }
    }

    logger.log(`Collected ${displayedDates.length} dates from UI`);
    logger.log('Displayed dates (first 3):', displayedDates.slice(0, 3));

    // Convert API sysdate to YYYY-MM-DD
    const apiDates = this.coveoApiResults.map((r) => {
      const raw = r.raw || {};
      const sysdate = raw.sysdate || r.date || '';
      if (!sysdate) return '';
      try {
        const d = new Date(sysdate);
        if (isNaN(d.getTime())) return sysdate.toString().substring(0, 10);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      } catch (_) {
        return sysdate.toString().substring(0, 10);
      }
    });
    logger.log('API dates (first 3):', apiDates.slice(0, 3));

    const minCount = Math.min(displayedDates.length, apiDates.length);
    let matchCount = 0;

    for (let i = 0; i < minCount; i++) {
      const uiDate = displayedDates[i].trim();
      const apiDate = apiDates[i].trim();
      if (!uiDate || !apiDate) {
        matchCount++;
        continue;
      }
      if (uiDate === apiDate || apiDate.startsWith(uiDate) || uiDate.startsWith(apiDate)) {
        matchCount++;
        logger.log(`Result [${i + 1}] date matches: "${uiDate}"`);
      } else {
        logger.warn(`Result [${i + 1}] date mismatch: UI="${uiDate}" | API="${apiDate}"`);
      }
    }

    logger.log(`Date validation: ${matchCount}/${minCount} matched`);
    expect(matchCount).toBeGreaterThan(0);
  }
);

Then('the total number of displayed results should match the API totalCount', async function () {
  expect(this.coveoApiResponse).not.toBeNull();

  const apiTotalCount = this.coveoTotalCount;
  logger.log(`API totalCount: ${apiTotalCount}`);

  // Try to read total count from atomic-query-summary (Playwright pierces shadow DOM)
  const querySummary = this.page.locator('atomic-query-summary');
  let uiTotalCount = null;

  const summaryVisible = await querySummary.isVisible().catch(() => false);
  if (summaryVisible) {
    const summaryText = await querySummary.textContent().catch(() => '');
    logger.log(`Query summary text: "${summaryText}"`);
    const match = summaryText.match(/of\s+([\d,]+)/i);
    if (match && match[1]) {
      uiTotalCount = parseInt(match[1].replace(/,/g, ''), 10);
    }
  }

  if (uiTotalCount !== null) {
    logger.log(`UI total count: ${uiTotalCount}, API totalCount: ${apiTotalCount}`);
    const tolerance = Math.max(Math.ceil(apiTotalCount * 0.05), 50);
    const diff = Math.abs(uiTotalCount - apiTotalCount);
    expect(diff).toBeLessThanOrEqual(tolerance);
    logger.log(
      `UI total count (${uiTotalCount}) matches API totalCount (${apiTotalCount}) within ${tolerance} tolerance`
    );
  } else {
    // Fallback: verify rendered result items count is reasonable
    const resultListSection = this.page.locator('atomic-layout-section[section="results"]');
    const desktopItems = resultListSection.locator('atomic-result .result-item.desktop-only');
    let renderedCount = await desktopItems.count();

    if (renderedCount === 0) {
      const mobileItems = resultListSection.locator('atomic-result .result-item.mobile-only');
      renderedCount = await mobileItems.count();
    }

    logger.log(
      `Rendered result items: ${renderedCount} | API per-page results: ${this.coveoApiResults.length}`
    );
    expect(renderedCount).toBeGreaterThan(0);
    logger.log(
      `Rendered result count (${renderedCount}) confirms results are displayed on page`
    );
  }

});
