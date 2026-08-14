#!/usr/bin/env node
/**
 * Detailed, self-contained HTML report (no Java / Allure needed).
 *
 * Reads reports/cucumber-report.json and produces reports/detailed-report.html:
 *   - Summary tiles: features, scenarios, passed / failed / skipped, pass-rate
 *   - Per-feature (page) breakdown table with pass/fail/skip counts
 *   - Failures section: feature, scenario, the failing step, the reason, and the
 *     screenshot captured at failure (embedded inline).
 *
 * Usage: node src/reporting/detailed-report.js [path/to/cucumber-report.json]
 */
const fs = require('fs');
const path = require('path');

const jsonPath = process.argv[2] || path.join(__dirname, '../../reports/cucumber-report.json');
const outPath = path.join(__dirname, '../../reports/detailed-report.html');

if (!fs.existsSync(jsonPath)) {
  console.error(`No cucumber JSON found at ${jsonPath}. Run the tests first (npm test).`);
  process.exit(1);
}

const features = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function scenarioStatus(steps) {
  const statuses = steps.map((s) => s.result && s.result.status).filter(Boolean);
  if (statuses.some((s) => ['failed', 'undefined', 'ambiguous'].includes(s))) return 'failed';
  if (statuses.some((s) => s === 'skipped' || s === 'pending')) return 'skipped';
  return 'passed';
}

function collectImages(steps) {
  const imgs = [];
  for (const step of steps) {
    const atts = step.embeddings || step.attachments || [];
    for (const a of atts) {
      const mime = a.mime_type || a.media_type || (a.media && a.media.type) || '';
      if (String(mime).startsWith('image/')) imgs.push({ mime, data: a.data });
    }
  }
  return imgs;
}

function collectText(steps) {
  const texts = [];
  for (const step of steps) {
    const atts = step.embeddings || step.attachments || [];
    for (const a of atts) {
      const mime = a.mime_type || a.media_type || '';
      if (String(mime).startsWith('text/') && a.data) {
        // json formatter stores text embeddings base64-encoded
        let t = a.data;
        try { t = Buffer.from(a.data, 'base64').toString('utf8'); } catch (_) { /* already text */ }
        texts.push(t);
      }
    }
  }
  return texts;
}

const totals = { features: 0, scenarios: 0, passed: 0, failed: 0, skipped: 0, durationNs: 0 };
const perFeature = [];
const failures = [];

for (const feature of features) {
  const elements = (feature.elements || []).filter((e) => e.type !== 'background');
  if (!elements.length) continue;
  totals.features++;
  const fRow = { name: feature.name, uri: feature.uri, passed: 0, failed: 0, skipped: 0, total: 0 };

  for (const el of elements) {
    const steps = el.steps || [];
    const status = scenarioStatus(steps);
    totals.scenarios++;
    fRow.total++;
    fRow[status]++;
    totals[status]++;
    steps.forEach((s) => { if (s.result && s.result.duration) totals.durationNs += s.result.duration; });

    if (status === 'failed') {
      const failStep = steps.find((s) => s.result && ['failed', 'undefined', 'ambiguous'].includes(s.result.status));
      const reason = (failStep && failStep.result && failStep.result.error_message)
        || collectText(steps).join('\n') || 'No error message captured';
      failures.push({
        feature: feature.name,
        scenario: el.name,
        step: failStep ? `${(failStep.keyword || '').trim()} ${failStep.name}` : '(unknown step)',
        reason,
        images: collectImages(steps),
      });
    }
  }
  perFeature.push(fRow);
}

const passRate = totals.scenarios ? Math.round((totals.passed / totals.scenarios) * 100) : 0;
const durationSec = (totals.durationNs / 1e9).toFixed(1);

const featureRows = perFeature.map((f) => {
  const page = (f.uri || '').split(/[\\/]/).pop().replace(/\.feature$/, '');
  const pct = f.total ? Math.round((f.passed / f.total) * 100) : 0;
  const barColor = f.failed ? '#e5484d' : '#30a46c';
  return `<tr>
    <td><strong>${esc(f.name)}</strong><div class="uri">${esc(page)}</div></td>
    <td class="num">${f.total}</td>
    <td class="num pass">${f.passed}</td>
    <td class="num fail">${f.failed || ''}</td>
    <td class="num skip">${f.skipped || ''}</td>
    <td class="barcell"><div class="bar"><span style="width:${pct}%;background:${barColor}"></span></div><span class="pct">${pct}%</span></td>
  </tr>`;
}).join('\n');

const failureCards = failures.length ? failures.map((f, i) => {
  const imgs = f.images.map((im) => `<img src="data:${im.mime};base64,${im.data}" alt="failure screenshot"/>`).join('');
  return `<div class="failcard">
    <div class="failhead"><span class="badge fail">FAILED</span> <strong>${esc(f.feature)}</strong> › ${esc(f.scenario)}</div>
    <div class="failstep">at step: <code>${esc(f.step)}</code></div>
    <div class="reason"><div class="reason-label">Reason</div><pre>${esc(f.reason)}</pre></div>
    ${imgs ? `<div class="shots"><div class="reason-label">Screenshot</div>${imgs}</div>` : '<div class="noshot">No screenshot captured</div>'}
  </div>`;
}).join('\n') : '<div class="allpass">✓ No failures 🎉</div>';

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>EXL Automation — Detailed Report</title>
<style>
  :root{--bg:#0f1115;--card:#181b22;--line:#272b34;--txt:#e6e8eb;--mut:#9aa4b2;--pass:#30a46c;--fail:#e5484d;--skip:#f5a623;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--txt);font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;padding:28px}
  h1{margin:0 0 4px;font-size:22px} .sub{color:var(--mut);margin-bottom:22px}
  .tiles{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:26px}
  .tile{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 20px;min-width:120px}
  .tile .n{font-size:28px;font-weight:700} .tile .l{color:var(--mut);font-size:12px;text-transform:uppercase;letter-spacing:.05em}
  .tile.pass .n{color:var(--pass)} .tile.fail .n{color:var(--fail)} .tile.skip .n{color:var(--skip)}
  .ring{--v:${passRate};background:conic-gradient(var(--pass) calc(var(--v)*1%),#2a2e37 0);border-radius:50%;width:74px;height:74px;display:flex;align-items:center;justify-content:center}
  .ring div{background:var(--card);width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700}
  table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-bottom:30px}
  th,td{padding:11px 14px;text-align:left;border-bottom:1px solid var(--line);vertical-align:middle}
  th{color:var(--mut);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
  td.num{text-align:center;width:70px;font-variant-numeric:tabular-nums} td.pass{color:var(--pass)} td.fail{color:var(--fail);font-weight:700} td.skip{color:var(--skip)}
  .uri{color:var(--mut);font-size:12px;font-family:ui-monospace,monospace}
  .bar{display:inline-block;width:140px;height:8px;background:#2a2e37;border-radius:6px;overflow:hidden;vertical-align:middle;margin-right:8px}
  .bar span{display:block;height:100%} .pct{color:var(--mut);font-size:12px} .barcell{white-space:nowrap}
  h2{font-size:16px;margin:8px 0 14px}
  .failcard{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--fail);border-radius:10px;padding:16px;margin-bottom:16px}
  .failhead{font-size:15px;margin-bottom:6px} .failstep{color:var(--mut);margin-bottom:10px} .failstep code{color:#e6e8eb}
  .badge{font-size:11px;padding:2px 8px;border-radius:20px;font-weight:700} .badge.fail{background:rgba(229,72,77,.15);color:var(--fail)}
  .reason-label{color:var(--mut);font-size:12px;text-transform:uppercase;letter-spacing:.04em;margin:8px 0 4px}
  pre{background:#0c0e12;border:1px solid var(--line);border-radius:8px;padding:12px;overflow:auto;color:#ffb4b4;white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:12.5px;max-height:280px}
  .shots img{max-width:100%;border:1px solid var(--line);border-radius:8px;margin-top:6px}
  .noshot{color:var(--mut);font-style:italic;margin-top:8px}
  .allpass{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:30px;text-align:center;color:var(--pass);font-size:18px;font-weight:700}
</style></head>
<body>
  <h1>EXL Automation — Detailed Report</h1>
  <div class="sub">Generated ${new Date().toLocaleString()} · total run time ~${durationSec}s</div>
  <div class="tiles">
    <div class="ring"><div>${passRate}%</div></div>
    <div class="tile"><div class="n">${totals.features}</div><div class="l">Features</div></div>
    <div class="tile"><div class="n">${totals.scenarios}</div><div class="l">Scenarios</div></div>
    <div class="tile pass"><div class="n">${totals.passed}</div><div class="l">Passed</div></div>
    <div class="tile fail"><div class="n">${totals.failed}</div><div class="l">Failed</div></div>
    <div class="tile skip"><div class="n">${totals.skipped}</div><div class="l">Skipped</div></div>
  </div>

  <h2>Per-feature breakdown</h2>
  <table>
    <thead><tr><th>Feature (page)</th><th class="num">Total</th><th class="num">Passed</th><th class="num">Failed</th><th class="num">Skipped</th><th>Pass rate</th></tr></thead>
    <tbody>${featureRows}</tbody>
  </table>

  <h2>Failures (${failures.length})</h2>
  ${failureCards}
</body></html>`;

fs.writeFileSync(outPath, html);
console.log(`Detailed report written: ${outPath}`);
console.log(`Features: ${totals.features} | Scenarios: ${totals.scenarios} | Passed: ${totals.passed} | Failed: ${totals.failed} | Skipped: ${totals.skipped} | Pass rate: ${passRate}%`);
