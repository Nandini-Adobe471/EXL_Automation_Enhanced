require('dotenv').config();

/**
 * Central environment configuration.
 * Single source of truth for URLs, credentials, and timeouts.
 * Reads from .env — copy .env.example to .env and fill in real values.
 */
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy .env.example to .env and fill in real values.`
    );
  }
  return value;
}

const ENV = {
  // Base application URL (stage by default)
  URL: process.env.EXL_URL || 'https://experienceleague-stage.adobe.com/en',

  // Credentials (required)
  EMAIL: required('EXL_EMAIL'),
  PASSWORD: required('EXL_PASSWORD'),

  // Common timeouts (ms)
  TIMEOUT_1: 1000,
  SHORT: 5000,
  MEDIUM: 10000,
  LONG: 20000,
  STEP_TIMEOUT: 90 * 1000,

  // Run mode
  HEADLESS: process.env.HEADLESS === 'true',

  // Browser engine: chromium (default) | chrome | msedge/edge | firefox | webkit/safari
  BROWSER: (process.env.BROWSER || 'chromium').toLowerCase(),

  // Channel override for the chromium engine: '' = bundled Chromium
  // (needs `npx playwright install`), 'msedge'/'chrome' = installed browser (no download).
  BROWSER_CHANNEL: process.env.BROWSER_CHANNEL || '',
};

module.exports = ENV;
