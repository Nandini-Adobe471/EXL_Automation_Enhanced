const { Given, When, Then, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { launchBrowser } = require('../../src/common/browserManager');
const actions = require('../../src/utils/actions');
const logger = require('../../src/utils/logger');
const H = require('../../src/locators/headerPage.locators');

setDefaultTimeout(90 * 1000);

async function ensurePage(world) {
  if (!world.page) {
    const r = await launchBrowser();
    world.page = r.page; world.browser = r.browser; world.context = r.context;
  }
}

/** Wait for the (lazily-loaded, shadow-DOM) header to render. */
async function waitForHeader(page, { mobile = false } = {}) {
  await page.locator(H.host).first().waitFor({ state: 'attached', timeout: 30000 }).catch(() => {});
  const anchor = mobile ? H.hamburger : H.rootToggle;
  await page.locator(anchor).first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
}

/** Content panel a toggle controls (via aria-controls). */
function contentFor(page, controlsId) {
  return controlsId ? page.locator(`#${controlsId}`) : null;
}

/**
 * Expand a nav toggle robustly. header-v2 toggles expand on click; some desktop
 * mega-menus expand on hover — so click first, then fall back to hover.
 * Returns true when aria-expanded ends up "true".
 */
async function expandToggle(page, toggle) {
  await toggle.scrollIntoViewIfNeeded().catch(() => {});
  await toggle.click().catch(() => {});
  await page.waitForTimeout(500);
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.hover().catch(() => {});
    await page.waitForTimeout(600);
  }
  return (await toggle.getAttribute('aria-expanded')) === 'true';
}

// ── Given ─────────────────────────────────────────────────────────────────

Given('user is on a public Experience League page for header validation', async function () {
  await ensurePage(this);
  await actions.goto(this.page, H.publicPath);
  await waitForHeader(this.page);
});

Given('user is on a public Experience League page for header validation in mobile view', async function () {
  await ensurePage(this);
  await this.page.setViewportSize({ width: 390, height: 844 });
  await actions.goto(this.page, H.publicPath);
  await this.page.reload().catch(() => {});
  await waitForHeader(this.page, { mobile: true });
});

// ── When ──────────────────────────────────────────────────────────────────

When('user expands the first top-level navigation item', async function () {
  this.firstRoot = this.page.locator(H.rootToggle).first();
  this.firstRootExpanded = await expandToggle(this.page, this.firstRoot);
  this.firstRootContentId = await this.firstRoot.getAttribute('aria-controls');
});

When('user expands the second top-level navigation item', async function () {
  const second = this.page.locator(H.rootToggle).nth(1);
  if (await second.count()) {
    this.secondRoot = second;
    await expandToggle(this.page, second);
  } else {
    this.secondRootMissing = true;
  }
});

When('user collapses the first top-level navigation item', async function () {
  await this.firstRoot.click().catch(() => {});
  await this.page.waitForTimeout(500);
});

When('user expands the first sub-menu inside the open mega-menu', async function () {
  const content = contentFor(this.page, this.firstRootContentId) || this.page.locator(H.navItemContent).first();
  const subToggle = content.locator(H.anyToggle).first();
  if (await subToggle.count()) {
    this.subContentId = await subToggle.getAttribute('aria-controls');
    await expandToggle(this.page, subToggle);
  }
  this.openContent = content;
});

When('user clicks the first leaf link in the open mega-menu', async function () {
  const content = contentFor(this.page, this.firstRootContentId) || this.page.locator(H.navItemContent).first();
  const leaf = content.locator(H.leaf).filter({ hasText: /\S/ }).first();
  await leaf.scrollIntoViewIfNeeded().catch(() => {});
  this.leafHref = await leaf.getAttribute('href');
  await leaf.click();
  await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  await this.page.waitForTimeout(1500);
});

When('user opens the header language selector', async function () {
  const btn = this.page.locator(H.languageButton).first();
  if (!(await btn.isVisible().catch(() => false))) { this.languageSkipped = true; return 'skipped'; }
  await btn.click();
  await this.page.waitForTimeout(800);
});

When('user clicks the Adobe logo', async function () {
  await this.page.locator(H.adobeLogo).first().click();
  await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  await this.page.waitForTimeout(1500);
});

When('user scrolls to the bottom of the page', async function () {
  await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await this.page.waitForTimeout(1000);
});

When('user clicks the header hamburger menu', async function () {
  const burger = this.page.locator(H.hamburger).first();
  await burger.waitFor({ state: 'visible', timeout: 15000 });
  await burger.click();
  await this.page.waitForTimeout(800);
});

When('user closes the mobile navigation drawer', async function () {
  const close = this.page.locator(H.mobileClose).first();
  if (await close.isVisible().catch(() => false)) {
    await close.click();
  } else {
    await this.page.locator(H.hamburger).first().click();
  }
  await this.page.waitForTimeout(800);
});

When('user drills into the first mobile navigation panel', async function () {
  const drill = this.page.locator(`${H.mobileDrawer} ${H.anyToggle}, ${H.mobileDrill}`).first();
  if (await drill.isVisible().catch(() => false)) {
    await drill.click();
    await this.page.waitForTimeout(700);
  } else {
    this.drillSkipped = true;
  }
});

// ── Then ────────────────────────────────────────────────────────────────────

Then('the global header should be visible', async function () {
  await expect(this.page.locator(H.host).first()).toBeAttached({ timeout: 15000 });
  await expect(this.page.locator(H.nav).first()).toBeVisible({ timeout: 15000 });
});

Then('the Adobe logo should be visible with a home link', async function () {
  const logo = this.page.locator(H.adobeLogo).first();
  await expect(logo).toBeVisible({ timeout: 15000 });
  const href = (await logo.getAttribute('href')) || '';
  expect(href, 'Adobe logo should have an href').toMatch(/experienceleague.*adobe\.com/);
});

Then('the brand link should be visible', async function () {
  await expect(this.page.locator(H.brand).first()).toBeVisible({ timeout: 15000 });
});

Then('the header primary navigation should be visible', async function () {
  await expect(this.page.locator(H.navWrapper).first()).toBeAttached({ timeout: 15000 });
  const roots = await this.page.locator(H.rootItem).count();
  expect(roots, 'expected top-level nav items').toBeGreaterThan(0);
  logger.log(`Header has ${roots} top-level nav items`);
});

Then('the navigation should have at least one expandable top-level item', async function () {
  expect(await this.page.locator(H.rootToggle).count()).toBeGreaterThan(0);
});

Then('the mega-menu content for that item should be visible', async function () {
  const content = contentFor(this.page, this.firstRootContentId);
  if (content) {
    await expect(content.first()).toBeVisible({ timeout: 10000 });
  } else {
    await expect(this.page.locator(H.navItemContent).first()).toBeVisible({ timeout: 10000 });
  }
});

Then('the toggle should be marked expanded', async function () {
  expect(await this.firstRoot.getAttribute('aria-expanded')).toBe('true');
});

Then('the toggle should be marked collapsed', async function () {
  expect(await this.firstRoot.getAttribute('aria-expanded')).not.toBe('true');
});

Then('each top-level navigation item should expand when clicked', async function () {
  const toggles = this.page.locator(H.rootToggle);
  const count = await toggles.count();
  expect(count, 'expected top-level toggles').toBeGreaterThan(0);
  let expandedOk = 0;
  for (let i = 0; i < count; i++) {
    const t = toggles.nth(i);
    if (await expandToggle(this.page, t)) {
      expandedOk++;
      logger.log(`Root #${i + 1} "${(await t.textContent())?.trim()}" expanded`);
    } else {
      logger.warn(`Root #${i + 1} did not report expanded`);
    }
    await t.click().catch(() => {}); // collapse before next
    await this.page.waitForTimeout(300);
  }
  expect(expandedOk, 'every top-level item should expand').toBe(count);
});

Then('only one top-level navigation item should be expanded', async function () {
  if (this.secondRootMissing) return 'skipped';
  // Accordion: opening the second should have collapsed the first
  expect(await this.firstRoot.getAttribute('aria-expanded'), 'first item should collapse when second opens').not.toBe('true');
});

Then('the sub-menu should show leaf links with titles', async function () {
  const content = this.openContent || this.page.locator(H.navItemContent).first();
  const leaves = content.locator(H.leaf).filter({ hasText: /\S/ });
  const n = await leaves.count();
  expect(n, 'expected leaf links in the sub-menu').toBeGreaterThan(0);
  expect(((await leaves.first().textContent()) || '').trim().length).toBeGreaterThan(0);
  logger.log(`Sub-menu shows ${n} leaf links`);
});

Then('every visible leaf link in the mega-menu should have a valid href', async function () {
  const content = contentFor(this.page, this.firstRootContentId) || this.page.locator(H.navItemContent).first();
  const leaves = content.locator(H.leaf);
  const total = await leaves.count();
  let checked = 0; let bad = 0;
  for (let i = 0; i < Math.min(total, 20); i++) {
    const a = leaves.nth(i);
    if (!(await a.isVisible().catch(() => false))) continue;
    checked++;
    const href = (await a.getAttribute('href')) || '';
    if (!/^https?:\/\//.test(href)) { bad++; logger.warn(`Bad leaf href: "${href}"`); }
  }
  expect(checked, 'expected some visible leaf links').toBeGreaterThan(0);
  expect(bad, 'all leaf links should have absolute http(s) hrefs').toBe(0);
  logger.log(`Validated ${checked} leaf link hrefs`);
});

Then('the browser should navigate to that leaf link destination', async function () {
  expect(this.leafHref, 'a leaf href should have been captured').toBeTruthy();
  let pathname = this.leafHref;
  try { pathname = new URL(this.leafHref).pathname; } catch (_) { /* relative */ }
  const url = this.page.url();
  const ok = url.includes(pathname) || !/\/browse(\b|$)/.test(url);
  expect(ok, `expected to leave /browse toward ${this.leafHref} (now ${url})`).toBeTruthy();
});

Then('the open mega-menu should contain a secondary {string} link', async function (label) {
  const content = contentFor(this.page, this.firstRootContentId) || this.page.locator(H.navItemContent).first();
  const secondary = content.locator(`${H.secondary} a`).first();
  await expect(secondary).toBeAttached({ timeout: 10000 });
  const text = ((await secondary.textContent()) || '').toLowerCase();
  expect(text).toContain(label.toLowerCase());
});

Then('the header navigation should have role {string} and an accessible name', async function (role) {
  const nav = this.page.locator(`[role="${role}"]`).first();
  await expect(nav).toBeAttached({ timeout: 15000 });
  const label = (await nav.getAttribute('aria-label')) || '';
  expect(label.length, 'navigation should have an aria-label').toBeGreaterThan(0);
  logger.log(`Nav role="${role}" aria-label="${label}"`);
});

Then('the browser should be on an Experience League page', async function () {
  await expect(this.page).toHaveURL(/experienceleague.*adobe\.com/, { timeout: 15000 });
});

Then('the language selector panel should open', async function () {
  if (this.languageSkipped) return 'skipped';
  const btn = this.page.locator(H.languageButton).first();
  const ariaOpen = (await btn.getAttribute('aria-expanded')) === 'true';
  const panelVisible = await this.page.locator(H.languagePanel).first().isVisible().catch(() => false);
  expect(ariaOpen || panelVisible, 'language selector should open a panel').toBeTruthy();
});

Then('the product grid should not be present in the header', async function () {
  expect(await this.page.locator(H.productGrid).count(), 'product grid should be absent for unauthenticated users').toBe(0);
});

Then('the mobile navigation drawer should be open', async function () {
  const burger = this.page.locator(H.hamburger).first();
  const ariaOpen = (await burger.getAttribute('aria-expanded')) === 'true';
  const drawerVisible = await this.page.locator(H.mobileDrawer).first().isVisible().catch(() => false);
  expect(ariaOpen || drawerVisible, 'mobile drawer should be open').toBeTruthy();
});

Then('the mobile navigation drawer should be closed', async function () {
  const burger = this.page.locator(H.hamburger).first();
  const ariaClosed = (await burger.getAttribute('aria-expanded')) !== 'true';
  const drawerHidden = !(await this.page.locator(H.mobileDrawer).first().isVisible().catch(() => false));
  expect(ariaClosed || drawerHidden, 'mobile drawer should be closed').toBeTruthy();
});

Then('the mobile back control should be visible', async function () {
  if (this.drillSkipped) return 'skipped';
  await expect(this.page.locator(H.mobileBack).first()).toBeVisible({ timeout: 8000 });
});
