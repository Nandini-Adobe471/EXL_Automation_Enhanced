@regression @header @skip-login
Feature: Global Header
  Functional coverage of the global header (exl-header-v2) on a public page:
  logo/brand, primary navigation with mega-menu expand/collapse and top-nav link
  clicking, leaf-link navigation, accessibility, sticky behaviour, language
  selector, product-grid visibility, and the mobile drawer.
  (Complements navigation.feature = nav-link navigation, and
  header-footer-404-check.feature = broken-link scan; no overlap.)

  # ── SANITY (smoke) ────────────────────────────────────────────────────────

  @sanity @header-visible
  Scenario: Header, logo and brand render on a public page
    Given user is on a public Experience League page for header validation
    Then the global header should be visible
    And the Adobe logo should be visible with a home link
    And the brand link should be visible

  @sanity @header-nav
  Scenario: Primary navigation renders with expandable top-level items
    Given user is on a public Experience League page for header validation
    Then the header primary navigation should be visible
    And the navigation should have at least one expandable top-level item

  @sanity @header-expand
  Scenario: Expanding a top-nav item reveals its mega-menu
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    Then the mega-menu content for that item should be visible
    And the toggle should be marked expanded

  # ── REGRESSION: mega-menu / top-nav clicking ───────────────────────────────

  @header-collapse
  Scenario: Collapsing an expanded top-nav item hides its mega-menu
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    And user collapses the first top-level navigation item
    Then the toggle should be marked collapsed

  @header-all-roots
  Scenario: Every top-level navigation item can be expanded on click
    Given user is on a public Experience League page for header validation
    Then each top-level navigation item should expand when clicked

  @header-accordion
  Scenario: Opening a second top-nav item collapses the first
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    And user expands the second top-level navigation item
    Then only one top-level navigation item should be expanded

  @header-submenu
  Scenario: Expanding a product sub-menu reveals its leaf links
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    And user expands the first sub-menu inside the open mega-menu
    Then the sub-menu should show leaf links with titles

  @header-leaf-hrefs
  Scenario: Leaf links inside an expanded mega-menu have valid hrefs
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    Then every visible leaf link in the mega-menu should have a valid href

  @header-leaf-navigate
  Scenario: Clicking a leaf link in the mega-menu navigates to its destination
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    And user clicks the first leaf link in the open mega-menu
    Then the browser should navigate to that leaf link destination

  @header-secondary-link
  Scenario: The mega-menu exposes a "browse all" secondary link
    Given user is on a public Experience League page for header validation
    When user expands the first top-level navigation item
    Then the open mega-menu should contain a secondary "browse all" link

  # ── REGRESSION: other header controls ──────────────────────────────────────

  @header-accessibility
  Scenario: Header navigation exposes correct accessibility roles
    Given user is on a public Experience League page for header validation
    Then the header navigation should have role "navigation" and an accessible name

  @header-logo-nav
  Scenario: Clicking the Adobe logo navigates to the home page
    Given user is on a public Experience League page for header validation
    When user clicks the Adobe logo
    Then the browser should be on an Experience League page

  @header-sticky
  Scenario: Header stays visible after scrolling down the page
    Given user is on a public Experience League page for header validation
    When user scrolls to the bottom of the page
    Then the global header should be visible

  @header-language
  Scenario: Language / region selector opens its panel
    Given user is on a public Experience League page for header validation
    When user opens the header language selector
    Then the language selector panel should open

  @header-product-grid
  Scenario: Product grid is not shown to unauthenticated users
    Given user is on a public Experience League page for header validation
    Then the product grid should not be present in the header

  # ── REGRESSION: mobile ─────────────────────────────────────────────────────

  @header-mobile-open
  Scenario: Mobile hamburger opens the navigation drawer
    Given user is on a public Experience League page for header validation in mobile view
    When user clicks the header hamburger menu
    Then the mobile navigation drawer should be open

  @header-mobile-close
  Scenario: The mobile navigation drawer can be closed
    Given user is on a public Experience League page for header validation in mobile view
    When user clicks the header hamburger menu
    And user closes the mobile navigation drawer
    Then the mobile navigation drawer should be closed

  @header-mobile-drill
  Scenario: Mobile drawer drills into a product panel and back
    Given user is on a public Experience League page for header validation in mobile view
    When user clicks the header hamburger menu
    And user drills into the first mobile navigation panel
    Then the mobile back control should be visible
