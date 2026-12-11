import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { hydratePayload } from '../web/src/data/dataLoader.js';
import {
  buildCsvContent,
  computeComparison,
  computePortfolioKpis,
  computeWaterfall,
  generateDynamicInsights,
} from '../web/src/data/metricsEngine.js';
import {
  createFilterStore,
  parseQueryToState,
  serializeStateToQuery,
} from '../web/src/state/filterStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'web', 'public', 'data');

const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));
const shardArrays = meta.shards.map((name) =>
  JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8')),
);
const dataset = hydratePayload(meta, shardArrays);
const expected = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'baseline_expected.json'), 'utf8'),
);

function assertKpisMatch(actual, target, label) {
  for (const [key, expVal] of Object.entries(target)) {
    assert.ok(key in actual, `${label}: missing KPI key "${key}"`);
    assert.ok(Number.isFinite(actual[key]), `${label}: KPI "${key}" is not finite (${actual[key]})`);
    assert.ok(
      Math.abs(actual[key] - expVal) <= 0.02,
      `${label} KPI "${key}": expected ${expVal}, got ${actual[key]}`,
    );
  }
}

test('Dataset Integrity & PII Exclusion', () => {
  assert.equal(dataset.records.length, 10000);
  const uniqueIds = new Set(dataset.records.map((r) => r.id));
  assert.equal(uniqueIds.size, 10000, 'Every loan record must have a distinct ID');

  assert.equal(meta.catCols.includes('emp_title'), false);
  assert.equal(meta.catCols.includes('zip_code'), false);
  for (const rec of dataset.records.slice(0, 50)) {
    assert.equal('emp_title' in rec, false);
    assert.equal('zip_code' in rec, false);
  }
});

test('Scenario A: Unfiltered baseline reconciles with baseline_expected.json and documented metrics', () => {
  const store = createFilterStore(dataset, { syncUrl: false });
  const bundle = store.getAnalytics();
  assertKpisMatch(bundle.kpis, expected.scenario_a_unfiltered, 'Scenario A');

  // Verify every Grade A-G matches grade_breakdown
  assert.equal(bundle.byGrade.length, 7);
  for (const gradeRow of bundle.byGrade) {
    const expGrade = expected.grade_breakdown[gradeRow.key];
    assert.ok(expGrade, `Unexpected grade ${gradeRow.key}`);
    assert.equal(gradeRow.total_loans, expGrade.total_loans);
    assert.ok(Math.abs(gradeRow.funded_exposure - expGrade.total_funded_exposure) <= 0.01);
    assert.ok(Math.abs(gradeRow.resolved_charge_off_rate - expGrade.resolved_charge_off_rate) <= 0.02);
    assert.ok(Math.abs(gradeRow.recovery_rate_pct - expGrade.recovery_rate_pct) <= 0.02);
  }

  // Weighted overall recovery rate != unweighted segment average
  const unweightedAvg =
    bundle.byGrade.reduce((s, g) => s + g.recovery_rate_pct, 0) / bundle.byGrade.length;
  assert.notEqual(
    Number(bundle.kpis.recovery_rate_pct.toFixed(2)),
    Number(unweightedAvg.toFixed(2)),
  );
});

test('Scenario B: Grade C filter + Cascading Subgrade options', () => {
  const store = createFilterStore(dataset, { syncUrl: false });
  store.setFilterValues('grade', ['C']);

  const bundle = store.getAnalytics();
  assertKpisMatch(bundle.kpis, expected.scenario_b_grade_c, 'Scenario B');

  const facets = store.getFacetOptions();
  const availableSubgrades = facets.subGrade.map((o) => o.value);
  assert.deepEqual(availableSubgrades, ['C1', 'C2', 'C3', 'C4', 'C5']);
});

test('Scenario C: Grade C + 60-month Term combined filtering & Waterfall reconciliation', () => {
  const store = createFilterStore(dataset, { syncUrl: false });
  store.setFilterValues('grade', ['C']);
  store.setFilterValues('termMonths', ['60']);

  const bundle = store.getAnalytics();
  assertKpisMatch(bundle.kpis, expected.scenario_c_grade_c_60m, 'Scenario C');

  const wf = computeWaterfall(bundle.kpis);
  assert.equal(wf.length, 4);
  const reconciled = wf[0].value + wf[1].value + wf[2].value;
  assert.ok(Math.abs(reconciled - wf[3].value) <= 0.02);
});

test('Scenario D: Fair FICO + Debt Consolidation + Charged Off multi-filter loss metrics', () => {
  const store = createFilterStore(dataset, { syncUrl: false });
  store.setFilterValues('ficoBand', ['Fair']);
  store.setFilterValues('purpose', ['debt_consolidation']);
  store.setFilterValues('loanStatus', ['Charged Off']);

  const bundle = store.getAnalytics();
  assertKpisMatch(bundle.kpis, expected.scenario_d_fair_debt_co, 'Scenario D');
});

test('Scenario E: Conflicting 0-record combination handles empty state cleanly + Reset restores baseline', () => {
  const store = createFilterStore(dataset, { syncUrl: false });
  store.setFilterValues('grade', ['A']);
  store.setFilterValues('subGrade', ['C1']);

  const emptyBundle = store.getAnalytics();
  assertKpisMatch(emptyBundle.kpis, expected.scenario_e_empty, 'Scenario E');
  assert.equal(emptyBundle.insights.length, 1);
  assert.match(emptyBundle.insights[0], /No loan records match/i);

  store.resetAllFilters();
  const restored = store.getAnalytics();
  assertKpisMatch(restored.kpis, expected.scenario_a_unfiltered, 'Restored Baseline');
});

test('Scenario F: Cross-tab persistence, URL serialization, Cross-filter, Comparison & CSV Export', () => {
  const store = createFilterStore(dataset, { syncUrl: false });
  store.setFilterValues('grade', ['C']);
  store.setFilterValues('termMonths', ['60']);
  store.setTab('drivers');
  assert.equal(store.getFilteredRecords().length, 978);

  store.setTab('recovery');
  assert.equal(store.getFilteredRecords().length, 978);
  assert.deepEqual(store.getState().filters.grade, ['C']);
  assert.deepEqual(store.getState().filters.termMonths, ['60']);

  // URL roundtrip & sanitization of bogus values
  const qs = serializeStateToQuery(store.getState());
  const parsed = parseQueryToState(`?${qs}&grade=C,BOGUS_GRADE`, store.getDatasetInfo().allowedValuesMap);
  assert.equal(parsed.activeTab, 'recovery');
  assert.deepEqual(parsed.filters.grade, ['C']);
  assert.deepEqual(parsed.filters.termMonths, ['60']);

  // Source-aware cross-filter: global KPIs narrow further while source visual keeps sibling context
  store.setCrossFilter({
    source: 'drivers_purpose',
    label: 'Purpose = Debt Consolidation',
    criteria: { purpose: 'debt_consolidation' },
  });
  const narrowed = store.getAnalytics();
  const sourceView = store.getAnalytics('drivers_purpose');
  assert.ok(narrowed.records.length < sourceView.records.length);
  assert.equal(sourceView.records.length, 978);

  // Comparison helper accuracy
  const { unfilteredKpis } = store.getDatasetInfo();
  const comp = computeComparison(narrowed.kpis, unfilteredKpis);
  assert.equal(comp.length, 8);
  assert.equal(comp[0].a, narrowed.kpis.total_loans);

  // Insights & CSV export check
  const insights = generateDynamicInsights(
    narrowed.kpis,
    narrowed.byGrade,
    narrowed.byPurpose,
    narrowed.byFico,
    narrowed.byState,
  );
  assert.ok(insights.length >= 1);

  const csv = buildCsvContent(
    narrowed.records.slice(0, 5),
    [
      { key: 'id', label: 'loan_id' },
      { key: 'grade', label: 'grade' },
    ],
    store.getFilterContextSummary(),
  );
  assert.match(csv, /^# Active Filter Context: /);
  assert.doesNotMatch(csv, /emp_title|zip_code/);
});
