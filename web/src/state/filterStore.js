/**
 * Centralized Global Filter Store, Cascading Facet Engine, URL Sync & Memoized Analytics Cache.
 * Synchronizes state across Executive Overview, Risk Drivers, and Loss & Recovery.
 */

import { ORDER_MAPS, formatPurpose } from '../data/dataLoader.js';
import {
  computePortfolioKpis,
  aggregateByDimension,
  aggregateTimeline,
  computeLossMatrix,
  computeWaterfall,
  generateDynamicInsights,
} from '../data/metricsEngine.js';

export const FILTER_SPECS = [
  { key: 'issueYear', field: 'issue_year', param: 'yr', label: 'Issue Year', type: 'multi', quick: false },
  { key: 'grade', field: 'grade', param: 'grade', label: 'Credit Grade', type: 'multi', quick: true },
  { key: 'subGrade', field: 'sub_grade', param: 'sub', label: 'Subgrade', type: 'multi', quick: false },
  { key: 'loanStatus', field: 'loan_status', param: 'status', label: 'Loan Status', type: 'multi', quick: true },
  { key: 'ficoBand', field: 'fico_band', param: 'fico', label: 'FICO Band', type: 'multi', quick: true },
  { key: 'dtiBand', field: 'dti_band', param: 'dti', label: 'DTI Band', type: 'multi', quick: false },
  { key: 'purpose', field: 'purpose', param: 'purpose', label: 'Loan Purpose', type: 'multi', quick: true, labelFn: formatPurpose },
  { key: 'termMonths', field: 'term_months', param: 'term', label: 'Loan Term', type: 'multi', quick: true, labelFn: (v) => `${v} months` },
  { key: 'addrState', field: 'addr_state', param: 'state', label: 'State', type: 'multi', quick: false, searchable: true },
  { key: 'empLength', field: 'emp_length', param: 'emp', label: 'Employment Length', type: 'multi', quick: false },
  { key: 'homeOwnership', field: 'home_ownership', param: 'home', label: 'Home Ownership', type: 'multi', quick: false },
  { key: 'verificationStatus', field: 'verification_status', param: 'verif', label: 'Income Verification', type: 'multi', quick: false },
];

export const VALID_TABS = ['overview', 'drivers', 'recovery'];

export function createEmptyFilters() {
  return {
    issueDateMin: '',
    issueDateMax: '',
    lastPaymentMin: '',
    lastPaymentMax: '',
    issueYear: [],
    grade: [],
    subGrade: [],
    loanStatus: [],
    ficoBand: [],
    dtiBand: [],
    purpose: [],
    termMonths: [],
    addrState: [],
    empLength: [],
    homeOwnership: [],
    verificationStatus: [],
  };
}

function getRecordValue(rec, field) {
  const val = rec[field];
  return val === null || val === undefined ? '' : String(val);
}

export function buildPredicate(filters, skipKey = null, extraCriteria = null) {
  const issueMin = skipKey === 'issueDate' ? '' : (filters.issueDateMin || '');
  const issueMax = skipKey === 'issueDate' ? '' : (filters.issueDateMax || '');
  const lpMin = skipKey === 'lastPaymentDate' ? '' : (filters.lastPaymentMin || '');
  const lpMax = skipKey === 'lastPaymentDate' ? '' : (filters.lastPaymentMax || '');

  const activeSets = [];
  for (const spec of FILTER_SPECS) {
    if (spec.key === skipKey) continue;
    const arr = filters[spec.key];
    if (arr && arr.length > 0) {
      activeSets.push({ field: spec.field, set: new Set(arr.map(String)) });
    }
  }

  const extraEntries = extraCriteria ? Object.entries(extraCriteria) : [];

  return (rec) => {
    if (issueMin && (!rec.issue_date || rec.issue_date < issueMin)) return false;
    if (issueMax && (!rec.issue_date || rec.issue_date > issueMax)) return false;
    if (lpMin && (!rec.last_payment_date || rec.last_payment_date < lpMin)) return false;
    if (lpMax && (!rec.last_payment_date || rec.last_payment_date > lpMax)) return false;

    for (let i = 0; i < activeSets.length; i++) {
      const { field, set } = activeSets[i];
      if (!set.has(getRecordValue(rec, field))) return false;
    }

    for (let i = 0; i < extraEntries.length; i++) {
      const [field, expected] = extraEntries[i];
      if (getRecordValue(rec, field) !== String(expected)) return false;
    }

    return true;
  };
}

export function applyRecordFilters(records, filters, { skipKey = null, extraCriteria = null } = {}) {
  const hasDate =
    (skipKey !== 'issueDate' && (filters.issueDateMin || filters.issueDateMax)) ||
    (skipKey !== 'lastPaymentDate' && (filters.lastPaymentMin || filters.lastPaymentMax));
  const hasSet = FILTER_SPECS.some((s) => s.key !== skipKey && filters[s.key]?.length > 0);
  const hasExtra = Boolean(extraCriteria && Object.keys(extraCriteria).length > 0);

  if (!hasDate && !hasSet && !hasExtra) {
    return records;
  }

  const pred = buildPredicate(filters, skipKey, extraCriteria);
  const out = [];
  for (let i = 0; i < records.length; i++) {
    if (pred(records[i])) out.push(records[i]);
  }
  return out;
}

function sortFacetValues(field, values) {
  const order = ORDER_MAPS[field];
  if (order) {
    return [...values].sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 || ib !== -1) {
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      }
      return a.localeCompare(b);
    });
  }
  return [...values].sort((a, b) => a.localeCompare(b));
}

export function serializeStateToQuery(state) {
  const params = new URLSearchParams();
  if (state.activeTab && state.activeTab !== 'overview') {
    params.set('tab', state.activeTab);
  }
  const f = state.filters;
  if (f.issueDateMin) params.set('id_min', f.issueDateMin);
  if (f.issueDateMax) params.set('id_max', f.issueDateMax);
  if (f.lastPaymentMin) params.set('lp_min', f.lastPaymentMin);
  if (f.lastPaymentMax) params.set('lp_max', f.lastPaymentMax);

  for (const spec of FILTER_SPECS) {
    const arr = f[spec.key];
    if (arr && arr.length > 0) {
      params.set(spec.param, arr.join(','));
    }
  }
  return params.toString();
}

export function parseQueryToState(searchString, allowedValuesMap = null) {
  const params = new URLSearchParams(searchString || '');
  const tabParam = params.get('tab');
  const activeTab = VALID_TABS.includes(tabParam) ? tabParam : 'overview';
  const filters = createEmptyFilters();

  const idMin = params.get('id_min');
  const idMax = params.get('id_max');
  const lpMin = params.get('lp_min');
  const lpMax = params.get('lp_max');
  if (idMin && /^\d{4}-\d{2}-\d{2}$/.test(idMin)) filters.issueDateMin = idMin;
  if (idMax && /^\d{4}-\d{2}-\d{2}$/.test(idMax)) filters.issueDateMax = idMax;
  if (lpMin && /^\d{4}-\d{2}-\d{2}$/.test(lpMin)) filters.lastPaymentMin = lpMin;
  if (lpMax && /^\d{4}-\d{2}-\d{2}$/.test(lpMax)) filters.lastPaymentMax = lpMax;

  for (const spec of FILTER_SPECS) {
    const raw = params.get(spec.param);
    if (!raw) continue;
    const allowed = allowedValuesMap?.[spec.key];
    const parsed = raw
      .split(',')
      .map((s) => s.trim())
      .filter((v) => v.length > 0 && (!allowed || allowed.has(v)));
    filters[spec.key] = Array.from(new Set(parsed));
  }

  return { activeTab, filters };
}

export function createFilterStore(dataset, { initialSearch = '', syncUrl = true } = {}) {
  const { meta, records } = dataset;

  // Build authoritative universe of allowed filter values from actual records
  const allowedValuesMap = {};
  for (const spec of FILTER_SPECS) {
    const s = new Set();
    for (let i = 0; i < records.length; i++) {
      const val = getRecordValue(records[i], spec.field);
      if (val !== '') s.add(val);
    }
    allowedValuesMap[spec.key] = s;
  }

  const initial = parseQueryToState(
    initialSearch || (typeof window !== 'undefined' ? window.location.search : ''),
    allowedValuesMap,
  );

  const state = {
    activeTab: initial.activeTab,
    filters: initial.filters,
    crossFilter: null, // { source: string, label: string, criteria: { [field]: value } }
    filtersExpanded: false,
  };

  const listeners = new Set();
  const analyticsCache = new Map();
  let facetCache = { key: null, value: null };

  // Precompute baseline unfiltered analytics once
  const unfilteredAnalytics = buildAnalyticsBundle(records, meta?.datasetVersion || 'v1', 'unfiltered');

  function makeStateKey(sourceIgnore = null) {
    const f = state.filters;
    const parts = [
      meta?.datasetVersion || 'v1',
      f.issueDateMin,
      f.issueDateMax,
      f.lastPaymentMin,
      f.lastPaymentMax,
      ...FILTER_SPECS.map((s) => `${s.key}:${f[s.key].join('|')}`),
    ];
    if (state.crossFilter && state.crossFilter.source !== sourceIgnore) {
      const cfEntries = Object.entries(state.crossFilter.criteria)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${v}`)
        .join('&');
      parts.push(`cf:${cfEntries}`);
    }
    return parts.join(';');
  }

  function getGlobalRecords() {
    return getAnalytics('__global_only__').records;
  }

  function getFilteredRecords(ignoreSource = null) {
    return getAnalytics(ignoreSource).records;
  }

  function getAnalytics(ignoreSource = null) {
    const effectiveIgnore = state.crossFilter && state.crossFilter.source === ignoreSource ? ignoreSource : null;
    const key = makeStateKey(effectiveIgnore);
    if (key === makeStateKey('__global_only__') && !hasActiveGlobalFilters() && !hasCrossForSource(effectiveIgnore)) {
      return unfilteredAnalytics;
    }
    if (analyticsCache.has(key)) {
      return analyticsCache.get(key);
    }
    const extraCriteria =
      state.crossFilter && state.crossFilter.source !== effectiveIgnore
        ? state.crossFilter.criteria
        : null;
    const subset = applyRecordFilters(records, state.filters, { extraCriteria });
    const bundle =
      subset === records && records.length === meta.totalRecords
        ? unfilteredAnalytics
        : buildAnalyticsBundle(subset, meta?.datasetVersion || 'v1', key);
    if (analyticsCache.size > 24) {
      const firstKey = analyticsCache.keys().next().value;
      analyticsCache.delete(firstKey);
    }
    analyticsCache.set(key, bundle);
    return bundle;
  }

  function hasCrossForSource(ignoreSource) {
    return Boolean(state.crossFilter && state.crossFilter.source !== ignoreSource);
  }

  function hasActiveGlobalFilters() {
    const f = state.filters;
    if (f.issueDateMin || f.issueDateMax || f.lastPaymentMin || f.lastPaymentMax) return true;
    return FILTER_SPECS.some((s) => f[s.key].length > 0);
  }

  function hasAnyActiveFilters() {
    return hasActiveGlobalFilters() || Boolean(state.crossFilter);
  }

  function countActiveFilters() {
    const f = state.filters;
    let count = 0;
    if (f.issueDateMin || f.issueDateMax) count++;
    if (f.lastPaymentMin || f.lastPaymentMax) count++;
    for (const spec of FILTER_SPECS) {
      if (f[spec.key].length > 0) count++;
    }
    if (state.crossFilter) count++;
    return count;
  }

  /**
   * Computes cascading / leave-one-out available option lists + counts for every filter dimension.
   */
  function getFacetOptions() {
    const cacheKey = makeStateKey(null);
    if (facetCache.key === cacheKey && facetCache.value) {
      return facetCache.value;
    }

    const result = {};
    for (const spec of FILTER_SPECS) {
      let extraCriteria = null;
      if (state.crossFilter?.criteria) {
        for (const [k, v] of Object.entries(state.crossFilter.criteria)) {
          if (k !== spec.field) {
            if (!extraCriteria) extraCriteria = {};
            extraCriteria[k] = v;
          }
        }
      }
      const subset = applyRecordFilters(records, state.filters, {
        skipKey: spec.key,
        extraCriteria,
      });
      const counts = new Map();
      for (let i = 0; i < subset.length; i++) {
        const val = getRecordValue(subset[i], spec.field);
        if (!val) continue;
        counts.set(val, (counts.get(val) || 0) + 1);
      }

      // Preserve currently selected values even if incompatible (with count 0) so user sees why 0 records matched
      const selected = new Set(state.filters[spec.key]);
      const allKeys = new Set([...counts.keys(), ...selected]);
      const ordered = sortFacetValues(spec.field, Array.from(allKeys));
      result[spec.key] = ordered.map((value) => ({
        value,
        label: spec.labelFn ? spec.labelFn(value) : value,
        count: counts.get(value) || 0,
        selected: selected.has(value),
      }));
    }

    facetCache = { key: cacheKey, value: result };
    return result;
  }

  function getActiveChips() {
    const chips = [];
    const f = state.filters;
    if (f.issueDateMin || f.issueDateMax) {
      chips.push({
        type: 'issueDate',
        label: `Issue Date: ${f.issueDateMin || '...'} to ${f.issueDateMax || '...'}`,
        remove: () => updateFilters({ issueDateMin: '', issueDateMax: '' }),
      });
    }
    if (f.lastPaymentMin || f.lastPaymentMax) {
      chips.push({
        type: 'lastPaymentDate',
        label: `Last Payment: ${f.lastPaymentMin || '...'} to ${f.lastPaymentMax || '...'}`,
        remove: () => updateFilters({ lastPaymentMin: '', lastPaymentMax: '' }),
      });
    }
    for (const spec of FILTER_SPECS) {
      const vals = f[spec.key];
      for (const val of vals) {
        const disp = spec.labelFn ? spec.labelFn(val) : val;
        chips.push({
          type: spec.key,
          value: val,
          label: `${spec.label}: ${disp}`,
          remove: () => toggleFilterValue(spec.key, val),
        });
      }
    }
    if (state.crossFilter) {
      chips.push({
        type: 'crossFilter',
        label: `Selection: ${state.crossFilter.label}`,
        remove: () => setCrossFilter(null),
      });
    }
    return chips;
  }

  function getFilterContextSummary() {
    const chips = getActiveChips();
    if (chips.length === 0) return 'All Loans (Unfiltered 10,000-record analytical sample)';
    return chips.map((c) => c.label).join(' | ');
  }

  function commitUrl() {
    if (!syncUrl || typeof window === 'undefined' || !window.history?.replaceState) return;
    const qs = serializeStateToQuery(state);
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
    window.history.replaceState(null, '', nextUrl);
  }

  function notify(reason = 'update') {
    commitUrl();
    for (const fn of listeners) {
      fn(state, reason);
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function setTab(tab) {
    if (!VALID_TABS.includes(tab) || state.activeTab === tab) return;
    state.activeTab = tab;
    notify('tab');
  }

  function setFiltersExpanded(expanded) {
    state.filtersExpanded = Boolean(expanded);
    notify('ui');
  }

  function updateFilters(patch) {
    state.filters = { ...state.filters, ...patch };
    notify('filters');
  }

  function setFilterValues(key, values) {
    const next = Array.from(new Set(values.map(String)));
    state.filters = { ...state.filters, [key]: next };
    notify('filters');
  }

  function toggleFilterValue(key, value) {
    const valStr = String(value);
    const cur = state.filters[key] || [];
    const exists = cur.includes(valStr);
    const next = exists ? cur.filter((v) => v !== valStr) : [...cur, valStr];
    state.filters = { ...state.filters, [key]: next };
    notify('filters');
  }

  function clearFilterKey(key) {
    if (key === 'issueDate') {
      state.filters = { ...state.filters, issueDateMin: '', issueDateMax: '' };
    } else if (key === 'lastPaymentDate') {
      state.filters = { ...state.filters, lastPaymentMin: '', lastPaymentMax: '' };
    } else if (key in state.filters) {
      state.filters = { ...state.filters, [key]: [] };
    }
    notify('filters');
  }

  function setCrossFilter(nextCross) {
    if (!nextCross) {
      if (!state.crossFilter) return;
      state.crossFilter = null;
      notify('crossFilter');
      return;
    }
    const sameSource = state.crossFilter?.source === nextCross.source;
    const sameCriteria =
      sameSource &&
      JSON.stringify(state.crossFilter.criteria) === JSON.stringify(nextCross.criteria);
    state.crossFilter = sameCriteria ? null : nextCross;
    notify('crossFilter');
  }

  function resetAllFilters() {
    state.filters = createEmptyFilters();
    state.crossFilter = null;
    notify('reset');
  }

  function getDatasetInfo() {
    return {
      meta,
      totalCount: records.length,
      unfilteredKpis: unfilteredAnalytics.kpis,
      unfilteredAnalytics,
      allowedValuesMap,
    };
  }

  function getState() {
    return state;
  }

  function getShareableUrl() {
    if (typeof window === 'undefined') return `?${serializeStateToQuery(state)}`;
    const qs = serializeStateToQuery(state);
    return `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ''}`;
  }

  return {
    getState,
    subscribe,
    setTab,
    setFiltersExpanded,
    updateFilters,
    setFilterValues,
    toggleFilterValue,
    clearFilterKey,
    setCrossFilter,
    resetAllFilters,
    hasActiveGlobalFilters,
    hasAnyActiveFilters,
    countActiveFilters,
    getFilteredRecords,
    getGlobalRecords,
    getAnalytics,
    getFacetOptions,
    getActiveChips,
    getFilterContextSummary,
    getDatasetInfo,
    getShareableUrl,
  };
}

function buildAnalyticsBundle(records, datasetVersion, cacheKey) {
  const kpis = computePortfolioKpis(records);
  const byGrade = aggregateByDimension(records, 'grade', (g) => `Grade ${g}`);
  const bySubGrade = aggregateByDimension(records, 'sub_grade');
  const byPurpose = aggregateByDimension(records, 'purpose', formatPurpose);
  const byFico = aggregateByDimension(records, 'fico_band');
  const byDti = aggregateByDimension(records, 'dti_band', (d) => `DTI ${d}%`);
  const byState = aggregateByDimension(records, 'addr_state');
  const byTerm = aggregateByDimension(records, 'term_months', (t) => `${t} Months`);
  const byHomeOwnership = aggregateByDimension(records, 'home_ownership');
  const byEmpLength = aggregateByDimension(records, 'emp_length');
  const byVerification = aggregateByDimension(records, 'verification_status');
  const byLoanStatus = aggregateByDimension(records, 'loan_status');
  const timelineMonth = aggregateTimeline(records, 'month', 'last_payment_date');
  const timelineYear = aggregateTimeline(records, 'year', 'last_payment_date');
  const lossMatrix = computeLossMatrix(records);
  const waterfall = computeWaterfall(kpis);
  const insights = generateDynamicInsights(kpis, byGrade, byPurpose, byFico, byState);

  return Object.freeze({
    datasetVersion,
    cacheKey,
    records,
    kpis,
    byGrade,
    bySubGrade,
    byPurpose,
    byFico,
    byDti,
    byState,
    byTerm,
    byHomeOwnership,
    byEmpLength,
    byVerification,
    byLoanStatus,
    timelineMonth,
    timelineYear,
    lossMatrix,
    waterfall,
    insights,
  });
}
