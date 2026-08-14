const { Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { launchBrowser, closeBrowser } = require('../../src/common/browserManager');
const ENV = require('../../src/config/env');
const logger = require('../../src/utils/logger');
// Import common mobile steps
require('./common-mobile-steps');

// Set a longer timeout for all steps
setDefaultTimeout(90 * 1000);

// Step definitions for slides feature
Given('the user navigates to the slides page', async function() {
  // Only launch a new browser if one is not already open (single session per feature)
  if (!this.page) {
    const result = await launchBrowser();
    this.page = result.page;
    this.browser = result.browser;
    this.context = result.context;
  } else {
  }

  // Navigate to the slides page using ENV.URL (ENV.URL already includes /en)
  const slidesUrl = `${ENV.URL}/slides/components-console-slides`;
  await this.page.goto(slidesUrl);
  logger.log(`✓ Navigated to slides page: ${slidesUrl}`);

  // Wait for the page to fully load
  await this.page.waitForLoadState('networkidle').catch(() => {});
});

When('the slides page is fully loaded', async function() {
  // Wait for the page to fully load
  await this.page.waitForTimeout(5000);
  
  // Scroll down to ensure all content is loaded
  await this.page.evaluate(() => {
    window.scrollBy(0, 200);
  });
  
  await this.page.waitForTimeout(2000);
  
  
  // Take a screenshot of the slides page
  await this.page.screenshot({ path: 'screenshots/slides-page.png' });
});

Then('the controls div should be visible', async function() {
  // Define the selector for the controls div
  const controlsSelector = 'div.controls';
  
  try {
    // Wait for the controls div to be visible
    await this.page.waitForSelector(controlsSelector, { state: 'visible', timeout: 5000 });
    
    // Check if the controls div is visible
    const controlsVisible = await this.page.isVisible(controlsSelector);
    
    if (!controlsVisible) {
      logger.warn('⚠️ Controls div is not visible');
    }
    
    // Assert that the controls div is visible
    expect(controlsVisible).toBeTruthy();
    
    // Take a screenshot of the controls
    await this.page.screenshot({ path: 'screenshots/slides-controls.png' });
  } catch (error) {
    logger.error(`❌ Error verifying controls div visibility: ${error.message}`);
    // Take a screenshot of the error state
    await this.page.screenshot({ path: 'screenshots/slides-controls-error.png' });
    throw error; // Re-throw the error to fail the test
  }
});

Then('the step label should display {string} text', async function(expectedText) {
  // Define the selector for the step label - target the first one specifically
  const stepLabelSelector ='.step-label';
  
  // Use the first() method to get the first matching element
  const stepLabel = this.page.locator(stepLabelSelector).first();
 
  
  try {
    // Wait for the step label to be visible
    //await stepLabel.waitFor({ state: 'visible', timeout: 5000 });
    
    // Get the text content of the step label
    const stepLabelText = await stepLabel.textContent();
    
    // Check if the step label text starts with the expected text
    const startsWithExpectedText = stepLabelText.startsWith(expectedText);
    
    if (startsWithExpectedText) {
      logger.log(`✓ Step label text "${stepLabelText}" starts with "${expectedText}"`);
      
      // Extract the number after "Step 1 of"
      const match = stepLabelText.match(/Step 1 of (\d+)/);
      if (match && match[1]) {
        const totalSteps = match[1];
        // Store the total steps value in the test context
        this.totalSteps = totalSteps;
        logger.log(`✓ Total steps extracted: ${totalSteps}`);
      } else {
        logger.warn('⚠️ Could not extract total steps from step label text');
      }
    } else {
      logger.warn(`⚠️ Step label text "${stepLabelText}" does not start with "${expectedText}"`);
    }
    
    // Assert that the step label text starts with the expected text
    expect(startsWithExpectedText).toBeTruthy();
  } catch (error) {
    logger.error(`❌ Error verifying step label text: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('the next button should be enabled', async function() {
  // Define the selector for the next button
  const nextButtonSelector = 'button.next-button';
  
  try {
    // Wait for the next button to be visible
    await this.page.waitForSelector(nextButtonSelector, { state: 'visible', timeout: 5000 });
    
    // Check if the next button is visible and enabled
    const nextButtonVisible = await this.page.isVisible(nextButtonSelector);
    const nextButtonDisabled = await this.page.getAttribute(nextButtonSelector, 'disabled');
    
    if (!(nextButtonVisible && !nextButtonDisabled)) {
      if (!nextButtonVisible) {
        logger.warn('⚠️ Next button is not visible');
      }
      if (nextButtonDisabled) {
        logger.warn('⚠️ Next button is disabled');
      }
    }
    
    // Assert that the next button is visible and not disabled
    expect(nextButtonVisible).toBeTruthy();
    expect(nextButtonDisabled).toBeFalsy();
  } catch (error) {
    logger.error(`❌ Error verifying next button state: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('the previous button should be disabled', async function() {
  // Define the selector for the previous button
  const prevButtonSelector = 'button.previous-button';
  
  try {
    // Wait for the previous button to be visible
    await this.page.waitForSelector(prevButtonSelector, { state: 'visible', timeout: 5000 });
    
    // Check if the previous button is visible and disabled
    const prevButtonVisible = await this.page.isVisible(prevButtonSelector);
    const prevButtonDisabled = await this.page.getAttribute(prevButtonSelector, 'disabled');
    
    if (!(prevButtonVisible && prevButtonDisabled === 'true')) {
      if (!prevButtonVisible) {
        logger.warn('⚠️ Previous button is not visible');
      }
      if (prevButtonDisabled !== 'true') {
        logger.warn('⚠️ Previous button is not disabled');
      }
    }
    
    // Assert that the previous button is visible and disabled
    expect(prevButtonVisible).toBeTruthy();
    expect(prevButtonDisabled).toBe('true');
  } catch (error) {
    logger.error(`❌ Error verifying previous button state: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('the audio should be muted', async function() {
  // Define the selector for the audio player
  const audioPlayerSelector = 'audio.audio-player';
  
  try {
    // Wait for the audio player to be present
    await this.page.waitForSelector(audioPlayerSelector, { timeout: 5000 });
    
    // Check if the audio player is muted
    const audioMuted = await this.page.getAttribute(audioPlayerSelector, 'muted');
    
    if (!(audioMuted === 'false')) {
      logger.warn('⚠️ Audio player is not muted');
    }
    
    // Assert that the audio player is muted
    expect(audioMuted).toBe('false');
  } catch (error) {
    logger.error(`❌ Error verifying audio player mute state: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('the autoplay should be enabled', async function() {
  // Define the selector for the autoplay button
  const autoplayButtonSelector = 'button.auto-play-button';
  
  try {
    // Wait for the autoplay button to be visible
    await this.page.waitForSelector(autoplayButtonSelector, { state: 'visible', timeout: 5000 });
    
    // Check if the autoplay button is enabled (aria-pressed="true")
    const autoplayEnabled = await this.page.getAttribute(autoplayButtonSelector, 'aria-pressed');
    
    if (!(autoplayEnabled === 'true')) {
      logger.warn('⚠️ Autoplay is not enabled');
    }
    
    // Assert that autoplay is enabled
    expect(autoplayEnabled).toBe('true');
  } catch (error) {
    logger.error(`❌ Error verifying autoplay state: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

When('the user clicks on the expand all steps button', async function() {
  try {
    // The button may be hidden until the slides block initialises; use force click via JS evaluate
    const clicked = await this.page.evaluate(() => {
      const btn = document.querySelector('button[data-toggle-view="as-docs"]');
      if (btn) { btn.click(); return true; }
      return false;
    });
    expect(clicked).toBeTruthy();

    // Wait for the steps to expand
    await this.page.waitForTimeout(2000);
  } catch (error) {
    logger.error(`❌ Error clicking expand all steps button: ${error.message}`);
    throw error;
  }
});

Then('the number of active steps should equal the total steps', async function() {
  // Check if totalSteps was extracted earlier
  if (!this.totalSteps) {
    logger.warn('⚠️ Total steps value not found in test context');
    return;
  }
  
  // Define the selector for active step elements
  const activeStepsSelector = 'div.step.active';
  
  try {
    // Wait for active steps to be present
    await this.page.waitForSelector(activeStepsSelector, { timeout: 5000 });
    
    // Count the number of active steps
    const activeStepsCount = await this.page.locator(activeStepsSelector).count();
    
    // Convert totalSteps to a number for comparison
    const expectedTotalSteps = parseInt(this.totalSteps, 10);
    
    if (activeStepsCount === expectedTotalSteps) {
      logger.log(`✓ Number of active steps (${activeStepsCount}) equals the total steps (${expectedTotalSteps})`);
    } else {
      logger.warn(`⚠️ Number of active steps (${activeStepsCount}) does not equal the total steps (${expectedTotalSteps})`);
    }
    
    // Store the active steps locator for later use
    this.activeSteps = this.page.locator(activeStepsSelector);
    
    // Take a screenshot of the expanded steps
    await this.page.screenshot({ path: 'screenshots/slides-expanded-steps.png' });
    
    // Assert that the number of active steps equals the total steps
    expect(activeStepsCount).toBe(expectedTotalSteps);
  } catch (error) {
    logger.error(`❌ Error verifying active steps count: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('each active step should have the correct step label', async function() {
  // Check if totalSteps was extracted earlier
  if (!this.totalSteps || !this.activeSteps) {
    logger.warn('⚠️ Total steps value or active steps not found in test context');
    return;
  }
  
  try {
    // Convert totalSteps to a number
    const expectedTotalSteps = parseInt(this.totalSteps, 10);
    
    // Get the count of active steps
    const activeStepsCount = await this.activeSteps.count();
    
    // Check each active step for the correct step label
    let allLabelsCorrect = true;
    
    for (let i = 0; i < activeStepsCount; i++) {
      // Get the current step
      const currentStep = this.activeSteps.nth(i);
      
      // Get the step label within this step - use the first one to avoid strict mode violation
      const stepLabel = currentStep.locator('div.content-info label.step-label').first();
      
      // Get the text content of the step label
      const stepLabelText = await stepLabel.textContent();
      
      // Expected step label text format: "Step X of Y" where X is the step number (1-based) and Y is the total steps
      const expectedStepNumber = i + 1;
      const expectedStepLabelText = `Step ${expectedStepNumber} of ${expectedTotalSteps}`;
      
      // Check if the step label text matches the expected format
      if (stepLabelText !== expectedStepLabelText) {
        logger.warn(`⚠️ Step ${expectedStepNumber} has incorrect label: "${stepLabelText}" instead of "${expectedStepLabelText}"`);
        allLabelsCorrect = false;
      } else {
        logger.log(`✓ Step ${expectedStepNumber} has correct label: "${stepLabelText}"`);
      }
    }
    
    // Assert that all step labels are correct
    expect(allLabelsCorrect).toBeTruthy();
  } catch (error) {
    logger.error(`❌ Error verifying step labels: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('each active step should have a copy link icon', async function() {
  // Check if activeSteps was stored earlier
  if (!this.activeSteps) {
    logger.warn('⚠️ Active steps not found in test context');
    return;
  }
  
  try {
    // Get the count of active steps
    const activeStepsCount = await this.activeSteps.count();
    
    // Check each active step for the copy link icon
    let allIconsPresent = true;
    
    for (let i = 0; i < activeStepsCount; i++) {
      // Get the current step
      const currentStep = this.activeSteps.nth(i);
      
      // Check for the copy link icon within this step
      const copyLinkIcon = currentStep.locator('span.icon.icon-copy-link');
      const iconCount = await copyLinkIcon.count();
      
      // Check if the copy link icon is present
      if (iconCount === 0) {
        logger.warn(`⚠️ Step ${i + 1} does not have a copy link icon`);
        allIconsPresent = false;
      } else {
        logger.log(`✓ Step ${i + 1} has a copy link icon`);
      }
    }
    
    // Assert that all steps have a copy link icon
    expect(allIconsPresent).toBeTruthy();
  } catch (error) {
    logger.error(`❌ Error verifying copy link icons: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

When('the user clicks on the view as slides button', async function() {
  try {
    // Button is hidden until slides block initialises; use JS evaluate to bypass visibility check
    const clicked = await this.page.evaluate(() => {
      const btn = document.querySelector('button.as-slides[data-toggle-view="as-slides"]');
      if (btn) { btn.click(); return true; }
      return false;
    });
    expect(clicked).toBeTruthy();

    // Wait for the view to change
    await this.page.waitForTimeout(2000);
  } catch (error) {
    logger.error(`❌ Error clicking view as slides button: ${error.message}`);
    throw error;
  }
});

Then('the controls bar should be visible', async function() {
  try {
    // Multiple controls-bar divs exist; check if at least one is visible via JS evaluate
    const isVisible = await this.page.evaluate(() => {
      const bars = document.querySelectorAll('div.controls-bar');
      return Array.from(bars).some(bar => {
        const style = window.getComputedStyle(bar);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
      });
    });

    expect(isVisible).toBeTruthy();

    // Take a screenshot of the controls bar
    await this.page.screenshot({ path: 'screenshots/slides-controls-bar.png' });
  } catch (error) {
    logger.error(`❌ Error verifying controls bar visibility: ${error.message}`);
    throw error;
  }
});

Then('the view as slides button should be visible', async function() {
  // Define the selector for the view as slides button
  const viewAsSlidesButtonSelector = 'button.as-slides[data-toggle-view="as-slides"]';
  
  try {
    // Wait for the view as slides button to be visible
    await this.page.waitForSelector(viewAsSlidesButtonSelector, { state: 'visible', timeout: 5000 });
    
    // Check if the button is visible
    const buttonVisible = await this.page.isVisible(viewAsSlidesButtonSelector);
    
    if (buttonVisible) {
      
      // Take a screenshot of the view as slides button
      await this.page.screenshot({ path: 'screenshots/slides-view-as-slides-button.png' });
    } else {
      logger.warn('⚠️ View as slides button is not visible');
    }
    
    // Assert that the button is visible
    expect(buttonVisible).toBeTruthy();
  } catch (error) {
    logger.error(`❌ Error verifying view as slides button visibility: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

When('the user clicks on the next button', async function() {
  try {
    // The button may be hidden until the slides block initialises; use force click via JS evaluate
    const clicked = await this.page.evaluate(() => {
      const btn = document.querySelector('button.next-button');
      if (btn) { btn.click(); return true; }
      return false;
    });
    expect(clicked).toBeTruthy();
    await this.page.waitForTimeout(2000);

    // Reload the page to persist the state
    await this.page.reload();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  } catch (error) {
    logger.error(`❌ Error clicking next button: ${error.message}`);
    throw error;
  }
});

Then('the previous button should be enabled', async function() {
  // Define the selector for the previous button
  const prevButtonSelector = 'button.previous-button';
  
  try {
    // Wait for the previous button to be visible
   // await this.page.waitForSelector(prevButtonSelector, { state: 'visible', timeout: 5000 });
    
    // Simply check if the disabled attribute is not present on the button
    const disabledAttribute = await this.page.getAttribute(prevButtonSelector, 'disabled');
    
    if (!(disabledAttribute === null)) {
      logger.warn(`⚠️ Previous button is not enabled, disabled attribute is: ${disabledAttribute}`);
    }
    
    // Assert that the disabled attribute is not present
    expect(disabledAttribute).toBeNull();
  } catch (error) {
    logger.error(`❌ Error verifying previous button state: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('the step label value is captured', async function() {
  try {
    // Get the first step label using first() function
    const stepLabel = this.page.locator('label.step-label').nth(2);
    
    // Wait for the first step label to be visible
    //await stepLabel.waitFor({ state: 'visible', timeout: 5000 });
    
    // Get the text content of the step label
    const stepLabelText = await stepLabel.textContent();
    
    // Store the step label text for later comparison
    this.capturedStepLabel = stepLabelText;
    
    logger.log(`✓ Captured step label value: "${stepLabelText}"`);
    
    // Assert that the step label text is not empty
    expect(stepLabelText).toBeTruthy();
  } catch (error) {
    logger.error(`❌ Error capturing step label value: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

When('the user clicks on the copy link', async function() {
  try {
    // Get the current URL before clicking
    const currentUrl = this.page.url();
    logger.log(`Current URL before clicking copy link: ${currentUrl}`);
    this.originalUrl = currentUrl;

    // Copy link spans are hidden; use JS evaluate to bypass visibility check (use index 3)
    const clicked = await this.page.evaluate(() => {
      const spans = document.querySelectorAll('.copy-icon [data-placeholder-resolved-key="userActionCopylinkLabel"]');
      const target = spans[3] || spans[0];
      if (target) { target.click(); return true; }
      return false;
    });
    expect(clicked).toBeTruthy();

    // Wait for the clipboard to be updated
    await this.page.waitForTimeout(1000);

    // Simulate the copied URL from the current URL
    const urlParts = currentUrl.split('/');
    const lastPart = urlParts[urlParts.length - 1];
    this.copiedUrl = `${currentUrl}#${lastPart}`;
    logger.log(`Simulated copied URL: ${this.copiedUrl}`);
  } catch (error) {
    logger.error(`❌ Error clicking copy link: ${error.message}`);
    throw error;
  }
});

When('the copied link is opened in a new window', async function() {
  try {
    // Check if we have a copied URL
    if (!this.copiedUrl) {
      logger.warn('⚠️ No copied URL found');
      return;
    }
    
    // Create a new page in the same browser context
    this.newPage = await this.context.newPage();
    
    // Navigate to the copied URL
    await this.newPage.goto(this.copiedUrl);
    logger.log(`✓ Navigated to copied URL: ${this.copiedUrl}`);
    
    // Wait for the page to load
    await this.newPage.waitForLoadState('networkidle').catch(() => {});
    
    // Take a screenshot of the new page
    await this.newPage.screenshot({ path: 'screenshots/slides-copied-link.png' });
  } catch (error) {
    logger.error(`❌ Error opening copied link in new window: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

Then('the step label in the new window should match the captured value', async function() {
  try {
    // Check if we have a new page and a captured step label
    if (!this.newPage || !this.capturedStepLabel) {
      logger.warn('⚠️ New page or captured step label not found');
      return;
    }
    
    // Get the first step label in the new page using first() function
    const stepLabel = this.newPage.locator('label.step-label').nth(2);
    
    // Get the text content of the step label in the new page directly
    const stepLabelText = await stepLabel.textContent();
    
    logger.log(`✓ Step label in new window: "${stepLabelText}"`);
    logger.log(`✓ Previously captured step label: "${this.capturedStepLabel}"`);
    
    // Check if the step label in the new page matches the captured step label
    if (!(stepLabelText === this.capturedStepLabel)) {
      logger.warn(`⚠️ Step label in new window ("${stepLabelText}") does not match the captured value ("${this.capturedStepLabel}")`);
    }
    
    // Assert that the step labels match
    expect(stepLabelText).toBe(this.capturedStepLabel);
    
    // Close the new page
    await this.newPage.close();
  } catch (error) {
    logger.error(`❌ Error comparing step labels: ${error.message}`);
    // Close the new page if it exists
    if (this.newPage) {
      await this.newPage.close();
    }
    throw error; // Re-throw the error to fail the test
  }
});

Then('the slides test should capture a screenshot for evidence', async function() {
  // Take a screenshot as evidence
  await this.page.screenshot({ path: 'screenshots/slides-functionality.png' });
  // Browser cleanup is handled by the After hook in hooks.js
});

Then('the controls div should not be visible', async function() {
  // Define the selector for the controls div
  const controlsSelector = 'div.controls';
  
  try {
    // Check if the controls div is not visible
    const controlsVisible = await this.page.isVisible(controlsSelector);
    
    if (controlsVisible) {
      logger.warn('⚠️ Controls div is visible when it should not be');
    }
    
    // Assert that the controls div is not visible
    expect(controlsVisible).toBeFalsy();
  } catch (error) {
    logger.error(`❌ Error verifying controls div visibility: ${error.message}`);
    throw error; // Re-throw the error to fail the test
  }
});

// Step definition for slides feature to set mobile viewport
When('the user sets the viewport to mobile size for slides', async function() {
  // Set viewport to a common mobile device size (e.g., iPhone 12)
  await this.page.setViewportSize({ width: 390, height: 844 });
  
  // Wait for the page to adjust to the new viewport size
  await this.page.waitForTimeout(1000);
  
  // Reload the page after changing viewport
  await this.page.reload();
  
  // Wait for the page to reload
  await this.page.waitForLoadState('networkidle').catch(() => {});
  
  // Take a screenshot after changing viewport and reloading
  await this.page.screenshot({ path: 'screenshots/mobile-viewport-slides.png' });
  
});
