// Diagnostic logging for step definitions. Silent by default so real test
// output (pass/fail, error stacks) isn't buried in noise; set DEBUG_LOGS=true
// to see step-by-step diagnostics while debugging a scenario locally.
const debugEnabled = process.env.DEBUG_LOGS === 'true';

function log(...args) {
  if (debugEnabled) {
    console.log(...args);
  }
}

function warn(...args) {
  if (debugEnabled) {
    console.warn(...args);
  }
}

function error(...args) {
  console.error(...args);
}

module.exports = { log, warn, error };
