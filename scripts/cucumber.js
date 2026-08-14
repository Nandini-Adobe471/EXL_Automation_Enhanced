#!/usr/bin/env node
/**
 * Portable cross-browser test launcher (no cross-env dependency).
 *
 * Usage:
 *   node scripts/cucumber.js <browser> [...cucumber args]
 *
 * <browser> is optional and one of:
 *   chromium | chrome | msedge | edge | firefox | webkit | safari
 * Anything else is passed straight through to cucumber-js.
 *
 * Examples:
 *   node scripts/cucumber.js msedge --profile single tests/features/browse-extended.feature
 *   node scripts/cucumber.js firefox --profile sanity
 *   npm run test:edge -- tests/features/browse.feature
 */
const { spawnSync } = require('child_process');
const path = require('path');

const KNOWN = ['chromium', 'chrome', 'msedge', 'edge', 'firefox', 'webkit', 'safari'];

const argv = process.argv.slice(2);
let browser = null;
const passthrough = [];
for (const a of argv) {
  if (browser === null && KNOWN.includes(a.toLowerCase())) {
    browser = a.toLowerCase();
  } else {
    passthrough.push(a);
  }
}

const env = { ...process.env };
if (browser) env.BROWSER = browser;

const cucumberBin = path.join(
  __dirname,
  '..',
  'node_modules',
  '@cucumber',
  'cucumber',
  'bin',
  'cucumber-js'
);

console.log(`\n[Launcher] Browser=${browser || env.BROWSER || 'chromium'} | args: ${passthrough.join(' ') || '(default profile)'}\n`);

const res = spawnSync(process.execPath, [cucumberBin, ...passthrough], {
  stdio: 'inherit',
  env,
  cwd: path.join(__dirname, '..'),
});

process.exit(res.status === null ? 1 : res.status);
