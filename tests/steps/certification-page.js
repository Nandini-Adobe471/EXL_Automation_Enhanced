const { Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { performLogin } = require('../../src/common/auth');
const actions = require('../../src/utils/actions');
const logger = require('../../src/utils/logger');
const L = require('../../src/locators/certificationPage.locators');

setDefaultTimeout(90 * 1000);

Given('user is logged in to Experience League for certification validation', async function () {
  if (!this.page) {
    await performLogin(this);
  }
});

When('user navigates to certification home page', async function () {
  await actions.goto(this.page, L.path);
});

Then('user should see {string} text in the marquee eyebrow', async function (expectedText) {
  const actualText = await actions.getText(this.page, L.marqueeEyebrow);
  expect(actualText).toBe(expectedText);
  logger.log(`✓ Marquee eyebrow text is "${actualText}" as expected`);
  await actions.screenshot(this.page, 'certification-page');
});

When('user clicks on the marquee-cta button', async function () {
  this.marqueeCtaHref = await actions.getAttribute(this.page, L.marqueeCta, 'href');
  logger.log(`✓ Marquee CTA button href: ${this.marqueeCtaHref}`);
});

Then('user should be redirected to certification.adobe.com', async function () {
  expect(this.marqueeCtaHref).toContain(L.expected.portalHost);
  await actions.screenshot(this.page, 'certification-page-marquee-cta');
});

When('user clicks on first media-wrapper cta button primary', async function () {
  const button = this.page.locator(L.primaryCertButton).first();
  await actions.expectVisible(this.page, button);
  this.primaryButtonHref = await button.getAttribute('href');
  logger.log(`✓ Primary certification button href: ${this.primaryButtonHref}`);
});

Then('user is navigated to certification certifications page', async function () {
  expect(this.primaryButtonHref).toContain(L.expected.certificationsUrl);
  await actions.screenshot(this.page, 'certification-page-primary-cta');
});

When('user clicks on first media-wrapper cta button secondary', async function () {
  const button = this.page.locator(L.secondaryCoursesButton).first();
  await actions.expectVisible(this.page, button);
  this.secondaryButtonHref = await button.getAttribute('href');
  logger.log(`✓ Secondary certification button href: ${this.secondaryButtonHref}`);
});

Then('user is redirected to certification courses page', async function () {
  expect(this.secondaryButtonHref).toContain(L.expected.coursesUrl);
  await actions.screenshot(this.page, 'certification-page-secondary-cta');
});
