const { Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { launchBrowser, closeBrowser } = require('../../src/common/browserManager');
const logger = require('../../src/utils/logger');

setDefaultTimeout(90 * 1000);

Given('user navigates to Experience League with adobeQA parameter', async function() {
  // Launch browser
  const result = await launchBrowser();
  this.page = result.page;
  this.browser = result.browser;
  this.context = result.context;

  // Clear cache, cookies, and permissions before navigating
  await this.context.clearCookies();
  await this.context.clearPermissions();

  // Navigate to the URL with adobeQA parameter
  await this.page.goto('https://experienceleague-stage.adobe.com/?adobeQA=aimNotification');

  // Wait for the page to fully load
  await this.page.waitForLoadState('networkidle').catch(() => {});

  // Verify we're on the Experience League page with the correct parameter
  const currentUrl = this.page.url();
  expect(currentUrl).toContain('experienceleague-stage.adobe.com');
  expect(currentUrl).toContain('adobeQA=aimNotification');
  logger.log(`Current URL: ${currentUrl}`);
});

When('user clicks on AI training link', async function() {
  // Find the AI training link by href
  const aiTrainingLink = this.page.locator('a[href="https://experienceleague-stage.adobe.com/en/ai-training"]');

  // Verify the AI training link is visible
  await expect(aiTrainingLink).toBeVisible();

  // Get the link text for logging
  const linkText = await aiTrainingLink.textContent();
  logger.log(`AI training link text: "${linkText.trim()}"`);

  // Click on the AI training link
  await aiTrainingLink.click();

  // Wait for navigation to complete
  await this.page.waitForLoadState('networkidle').catch(() => {});
});

Then('user should be redirected to AI training page', async function() {
  // Verify we're on the AI training page
  const currentUrl = this.page.url();
  expect(currentUrl).toContain('/en/ai-training');
  logger.log(`Successfully redirected to AI training page: ${currentUrl}`);

  // Optionally verify page content or title
  const pageTitle = await this.page.title();
  logger.log(`Page title: "${pageTitle}"`);

  // Store the AI training URL for later use
  this.aiTrainingUrl = currentUrl;

  // Close the browser after verifying the redirect
  if (this.browser) {
    await closeBrowser(this.browser);
  }
});

When('user reloads the page', async function() {
  // Launch a new browser instance
  const result = await launchBrowser();
  this.page = result.page;
  this.browser = result.browser;
  this.context = result.context;

  // Clear cache, cookies, and permissions before navigating
  await this.context.clearCookies();
  await this.context.clearPermissions();

  // Navigate to the AI training URL again
  await this.page.goto(this.aiTrainingUrl);

  // Wait for the page to fully load
  await this.page.waitForLoadState('networkidle').catch(() => {});
});

Then('AI training page should be displayed', async function() {
  // Verify we're still on the AI training page after reload
  const currentUrl = this.page.url();
  expect(currentUrl).toContain('/en/ai-training');
  logger.log(`AI training page is displayed after reload: ${currentUrl}`);

  // Verify the page is loaded properly by checking for common elements
  const pageContent = this.page.locator('body');
  await expect(pageContent).toBeVisible();

  // Clean up - close the browser
  if (this.browser) {
    await closeBrowser(this.browser);
  }
});
