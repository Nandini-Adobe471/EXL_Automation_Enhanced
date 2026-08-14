/**
 * Locators & routes for the Browse page (/browse).
 * Selectors are taken from the EXLM source blocks:
 *   blocks/browse-filters, blocks/browse-rail, blocks/browse-breadcrumb,
 *   scripts/browse-card.
 * Any DOM change to those blocks is reflected here only.
 */
module.exports = {
  path: '/browse',

  // ── browse-filters block ────────────────────────────────────────────────
  filters: {
    form: '.browse-filters-form',
    searchInput: '.browse-filters-search input.search-input, .filter-input-search input',
    clearButton: '.browse-filters-clear',

    // A filter category dropdown, addressable by its coveo field id
    dropdown: (fieldId) => `.filter-dropdown[data-filter-type="${fieldId}"]`,
    dropdownContent: '.filter-dropdown-content',
    dropdownOpen: '.filter-dropdown.open, .filter-dropdown-content.open',
    checkbox: 'input[type="checkbox"]',
    checkboxByLabel: (label) => `input[type="checkbox"][data-label="${label}"]`,

    // Applied-filter tag chips
    tagsContainer: '.browse-tags-container',
    tag: '.browse-tags',
    tagClose: '.browse-tags .icon-close',

    // Results
    results: '.browse-filters-results',
    noResults: '.browse-filters-results.no-results',
    cardItem: '.browse-filter-card-item',
    resultsCount: '.browse-filters-results-count',
    shimmer: '.browse-card-shimmer',
    inputSelected: '.browse-filters-input-selected',

    // Sort
    sortContainer: '.sort-container',
    sortButton: '.sort-drop-btn',
    sortMenuOpen: '.sort-container .show',

    // Pagination
    pagination: '.browse-filters-pagination',
    pageInput: 'input.browse-filters-pg-search-input',
    paginationText: '.browse-filters-pagination-text',
    navArrow: '.nav-arrow',
    nextArrow: '.right-nav-arrow',
    navArrowHidden: '.nav-arrow-hidden',

    // Search suggestions popover
    suggestionsPopover: '.search-suggestions-popover',
    suggestionsHidden: '.search-suggestions-popover-hide',
    suggestionOption: '.search-suggestions-popover li.search-picker-label',

    // Common coveo field ids used as filter categories
    fields: {
      contentType: 'el_contenttype',
      product: 'el_product',
      role: 'el_role',
      level: 'el_level',
    },
    // Visible dropdown-toggle button labels
    labels: {
      contentType: 'Content Type',
      product: 'Product',
      role: 'Role',
      experienceLevel: 'Experience Level',
    },
  },

  // ── browse-rail block ───────────────────────────────────────────────────
  rail: {
    browseBy: 'ul.browse-by',
    products: 'ul.products',
    subPages: 'ul.subPages',
    toggle: '.js-toggle',
    hasSubPages: 'li.hasSubPages',
    active: '.is-active',
    viewMore: '.viewMoreLink',
    viewLess: '.viewLessLink',
    browseMoreProducts: '.browse-more-products',
    // Any list item link inside the rail
    anyItemLink: 'ul.browse-by a, ul.products a, ul.subPages a',
  },

  // ── browse-card (result card) ───────────────────────────────────────────
  card: {
    root: '.browse-card',
    content: '.browse-card-content',
    title: '.browse-card-title-text',
    tagText: '.browse-card-tag-text',
    metaInfo: '.browse-card-meta-info',
    options: '.browse-card-options',
    bookmark: '.browse-card-options .bookmark',
    copyLink: '.browse-card-options .copy-link',
    cta: '.browse-card-cta-element',
    contentTypeAttr: 'data-analytics-content-type',
  },

  // ── browse-breadcrumb block ─────────────────────────────────────────────
  breadcrumb: {
    root: '.browse-breadcrumb',
    browseLink: 'a:has-text("Browse")',
  },
};
