const { setWorldConstructor, World } = require('@cucumber/cucumber');

/**
 * Custom Cucumber World.
 * Gives every scenario a typed, shared context (page/browser/context plus
 * scratch state for captured API data) and a convenience log->Allure attach.
 * Using a class keeps `this` predictable across step files.
 */
class ExlWorld extends World {
  constructor(options) {
    super(options);
    this.page = null;
    this.browser = null;
    this.context = null;
    // Scratch space for API-capture scenarios
    this.api = {};
  }

  /** Attach arbitrary text to the Allure/cucumber report for this step. */
  attachText(name, text) {
    this.attach(`${name}: ${text}`, 'text/plain');
  }
}

setWorldConstructor(ExlWorld);

module.exports = { ExlWorld };
