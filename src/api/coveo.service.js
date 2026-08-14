const { COVEO_SEARCH_PATTERN, COVEO_SEARCH_REGEX } = require('./endpoints');
const logger = require('../utils/logger');

/**
 * Coveo search API service.
 *
 * The Coveo call fires from inside the page as the user searches, so we can't
 * call it directly — instead we observe it. This service centralises the two
 * capture strategies the suite relies on:
 *   1. A context-level route intercept that survives cross-page navigation.
 *   2. A one-shot page.waitForResponse tied to a specific user action.
 */
const coveoService = {
  /**
   * Registers a context-level route that captures every Coveo search response
   * into `store` ({ response, results, totalCount }). Survives navigations.
   * Call once after login, before triggering searches.
   */
  async captureViaRoute(context, store) {
    await context.route(COVEO_SEARCH_PATTERN, async (route) => {
      const response = await route.fetch();
      try {
        const body = await response.json();
        if (body && Array.isArray(body.results)) {
          store.response = body;
          store.results = body.results;
          store.totalCount = body.totalCount;
          logger.log(`[Coveo] captured ${body.results.length} results, totalCount=${body.totalCount}`);
        }
      } catch (e) {
        logger.error('[Coveo] could not parse response JSON:', e.message);
      }
      await route.fulfill({ response });
    });
  },

  /**
   * Returns a promise that resolves when the next successful Coveo search
   * response is seen on `page`. Await it *before* performing the search action.
   */
  waitForSearchResponse(page, timeout = 30000) {
    return page.waitForResponse(
      (response) => COVEO_SEARCH_REGEX.test(response.url()) && response.status() === 200,
      { timeout }
    );
  },

  /** Parse a captured Playwright response into { response, results, totalCount }. */
  async parseResponse(coveoResponse) {
    const body = await coveoResponse.json().catch(() => null);
    if (body && Array.isArray(body.results)) {
      return { response: body, results: body.results, totalCount: body.totalCount };
    }
    return { response: null, results: null, totalCount: null };
  },
};

module.exports = coveoService;
