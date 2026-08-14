const { Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { launchBrowser, closeBrowser } = require('../../src/common/browserManager');
const ENV = require('../../src/config/env');
const logger = require('../../src/utils/logger');
// Import common mobile steps
require('./common-mobile-steps');

setDefaultTimeout(90 * 1000);

Given('user navigates to Experience League tutorials page', async function() {
  // Only launch a new browser if one is not already open (single session per feature)
  if (!this.page) {
    const result = await launchBrowser();
    this.page = result.page;
    this.browser = result.browser;
    this.context = result.context;
  } else {
  }

  // Navigate to the Experience League tutorials page
  await this.page.goto(`${ENV.URL}/docs/home-tutorials`);

  // Wait for the page to fully load
  await this.page.waitForLoadState('networkidle').catch(() => {});

});

Then('user should see {string} in the breadcrumb navigation', async function(expectedText) {
  // Find the breadcrumb navigation element
  const breadcrumbsBlock = this.page.locator('div.breadcrumbs.block');
  await expect(breadcrumbsBlock).toBeVisible({ timeout: 10000 });
  
  // Find the Tutorials link in the breadcrumb
  const tutorialsLink = breadcrumbsBlock.locator('a:text("Tutorials")');
  await expect(tutorialsLink).toBeVisible({ timeout: 5000 });
  
  // Get the text content of the link
  const actualText = await tutorialsLink.textContent();
  
  // Verify the text matches the expected text
  expect(actualText.trim()).toBe(expectedText);
  logger.log(`✓ Breadcrumb contains "${actualText.trim()}" as expected`);
  
  // Take a screenshot for verification
  await this.page.screenshot({ path: 'screenshots/tutorials-breadcrumb.png' });
  
  // Browser cleanup is handled by the After hook in hooks.js
});
