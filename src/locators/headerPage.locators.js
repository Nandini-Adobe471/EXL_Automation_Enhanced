/**
 * Locators for the global Header (exl-header-v2), captured from the LIVE stage DOM.
 *
 * The header renders inside an OPEN shadow DOM (<exl-header>). Playwright's CSS
 * locators pierce open shadow roots automatically, so plain page.locator(...)
 * selectors work.
 *
 * NOTE: the header only renders on PUBLIC pages (e.g. /browse). /home redirects
 * unauthenticated users to the Adobe sign-in page, so header tests use /browse.
 */
module.exports = {
  // Public page that reliably renders the global header without auth
  publicPath: '/browse',

  host: 'exl-header',
  wrapper: '#header-wrapper',
  headerClip: '.header-clip',
  nav: 'nav[aria-label="Main navigation"]',

  adobeLogo: '.adobe-logo a',
  brand: '.brand a',

  // Primary navigation (desktop)
  navWrapper: '.nav-wrapper',
  rootItem: 'li.nav-item-root',
  rootToggle: 'button.nav-item-toggle-root',
  anyToggle: 'button.nav-item-toggle',
  toggleText: '.nav-item-toggle-text',
  navItemContent: '.nav-item-content',
  leaf: 'li.nav-item-leaf a',
  subtitle: '.nav-item-subtitle',
  secondary: 'ul.nav-items-secondary',

  // Mobile drawer
  hamburger: 'button.nav-hamburger',
  mobileDrawer: '#nav-mobile-drawer',
  mobileClose: 'button.nav-mobile-close',
  mobileDrill: 'button.nav-mobile-drill-toggle',
  mobileBack: 'button.nav-mobile-panel-back',
  mobileSignin: 'button.nav-mobile-signin',
  mobileBody: '.nav-mobile-body',

  // Language selector
  languageButton: 'button.language-selector-button',
  // popover/panel that opens after clicking language (best-effort — kept broad)
  languagePanel: '.language-selector-popover, [class*="language"][class*="popover"], .language-dropdown',

  // Auth / product grid (signed-in users only) — used for negative checks / guards
  signIn: '.sign-in',
  search: '.search',
  productGrid: '.product-grid',
};
