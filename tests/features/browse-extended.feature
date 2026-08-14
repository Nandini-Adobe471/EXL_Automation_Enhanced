@regression @browse-extended @skip-login
Feature: Browse page - extended coverage
  Additional Browse-page regression/sanity scenarios that complement the
  existing browse.feature (search, filter tag chips, clear filters, sort,
  no-results, pagination-by-page-number, rail expand/collapse, deep-link,
  and result-card anatomy). No overlap with existing browse scenarios.

  # ── SANITY (smoke) ────────────────────────────────────────────────────────

  @sanity @browse-search
  Scenario: Keyword search on the browse page returns result cards
    Given user opens the Experience League browse page
    When user types "Analytics" in the browse filters search box
    Then browse result cards should be displayed

  @sanity @browse-filter-tag
  Scenario: Selecting a filter option creates a removable tag chip
    Given user opens the Experience League browse page
    When user opens the "Content Type" filter and selects the first option
    Then an applied filter tag chip should be visible
    And the browse filters should be marked as active

  @sanity @browse-clear-filters
  Scenario: Clear filters resets the applied filters
    Given user opens the Experience League browse page
    When user opens the "Content Type" filter and selects the first option
    And user clicks the clear filters button
    Then no applied filter tag chips should remain

  # ── REGRESSION ────────────────────────────────────────────────────────────

  @browse-tag-removal
  Scenario: Removing a filter tag chip clears that filter
    Given user opens the Experience League browse page
    When user opens the "Content Type" filter and selects the first option
    And user removes the first applied filter tag chip
    Then no applied filter tag chips should remain

  @browse-multi-select
  Scenario: Selecting multiple options shows a count on the filter button
    Given user opens the Experience League browse page
    When user opens the "Content Type" filter and selects the first two options
    Then the "Content Type" filter button should show a selected count of at least 2

  @browse-no-results
  Scenario: A nonsense keyword shows the no-results empty state
    Given user opens the Experience League browse page
    When user types "zzqxnonexistentterm12345" in the browse filters search box
    Then the browse no-results empty state should be shown

  @browse-sort
  Scenario: Changing the sort option reloads the results
    Given user opens the Experience League browse page
    Then browse result cards should be displayed
    When user opens the browse sort dropdown
    And user selects a different sort option
    Then browse result cards should be displayed

  @browse-pagination-input
  Scenario: Navigating to a specific page via the page-number input
    Given user opens the Experience League browse page
    Then browse result cards should be displayed
    When user enters page number "2" in the pagination input
    Then the pagination should reflect page "2"

  @browse-rail-expand
  Scenario: Expanding a collapsible section in the browse rail reveals sub-items
    Given user opens the Experience League browse page
    When user expands the first collapsible section in the browse rail
    Then the expanded section sub-items should be visible

  @browse-deeplink
  Scenario: Loading the browse page with a filter hash pre-applies the filter
    Given user opens the browse page with content type filter "Tutorial" in the URL
    Then an applied filter tag chip should be visible

  @browse-card-anatomy
  Scenario: Each result card exposes a title, tag and action options
    Given user opens the Experience League browse page
    Then browse result cards should be displayed
    And the first result card should have a title, a tag and action options
