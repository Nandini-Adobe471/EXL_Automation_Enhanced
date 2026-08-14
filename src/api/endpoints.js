/**
 * Central registry of external API endpoints & match patterns used by the suite.
 * Extracted from step files so URL/org changes live in one place.
 */
const COVEO_ORG = 'adobesystemsincorporatednonprod1';

module.exports = {
  COVEO_ORG,

  // Playwright route glob for intercepting the Coveo search call
  COVEO_SEARCH_PATTERN: `**/rest/search/v2?organizationId=${COVEO_ORG}**`,

  // Regex used with page.waitForResponse to match the Coveo search response
  COVEO_SEARCH_REGEX: new RegExp(`${COVEO_ORG}\\.org\\.coveo\\.com/rest/search/v2`),

  // Full base for direct API assertions if needed
  COVEO_SEARCH_URL: `https://${COVEO_ORG}.org.coveo.com/rest/search/v2`,
};
