/**
 * Pure, SQL-aligned financial risk metrics and aggregation engine.
 * Reconciles 1:1 with sql/07_analytical_views.sql and Data/analytics/kpi_definitions.csv.
 */

import { ORDER_MAPS, formatPurpose } from './dataLoader.js';

export function computeMedian(values) {
  const valid = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) valid.push(v);
  }
  const n = valid.length;
  if (n === 0) return 0;
  valid.sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
}

export function computePortfolioKpis(records) {
  const n = records.length;
  if (n === 0) {
    return {
      total_loans: 0,
      total_loan_amount: 0,
      total_funded_exposure: 0,
      avg_loan_amount: 0,
      avg_int_rate: 0,
      avg_fico_score: 0,
      avg_dti: 0,
      median_annual_inc: 0,
      fully_paid_loans: 0,
      charged_off_loans: 0,
      resolved_loans: 0,
      active_loans: 0,
      delinquent_active_loans: 0,
      resolved_charge_off_rate: 0,
      active_delinquency_rate: 0,
      total_payments_received: 0,
      total_principal_received: 0,
      total_interest_received: 0,
      total_recoveries: 0,
      charged_off_exposure: 0,
      co_principal_recovered: 0,
      co_interest_recovered: 0,
      co_recoveries: 0,
      recovery_rate_pct: 0,
      estimated_unrecovered_principal: 0,
      estimated_net_loss_pct: 0,
    };
  }

  let totalLoanAmnt = 0;
  let totalFunded = 0;
  let sumRate = 0;
  let sumFico = 0;
  let sumDti = 0;
  let resolved = 0;
  let active = 0;
  let delinqActive = 0;
  let fullyPaid = 0;
  let chargedOff = 0;
  let sumPymnt = 0;
  let sumPrncp = 0;
  let sumInt = 0;
  let sumRec = 0;
  let coExp = 0;
  let coPrn = 0;
  let coInt = 0;
  let coRec = 0;
  let unrec = 0;
  const incomes = new Array(n);

  for (let i = 0; i < n; i++) {
    const r = records[i];
    totalLoanAmnt += r.loan_amnt;
    totalFunded += r.funded_amnt;
    sumRate += r.int_rate;
    sumFico += r.fico_score;
    sumDti += r.dti;
    incomes[i] = r.annual_inc;

    sumPymnt += r.total_pymnt;
    sumPrncp += r.total_rec_prncp;
    sumInt += r.total_rec_int;
    sumRec += r.recoveries;

    if (r.resolved_flag === 1) resolved++;
    else {
      active++;
      if (r.delinquent_flag === 1) delinqActive++;
    }

    if (r.loan_status === 'Fully Paid') fullyPaid++;
    else if (r.loan_status === 'Charged Off') {
      chargedOff++;
      coExp += r.funded_amnt;
      coPrn += r.total_rec_prncp;
      coInt += r.total_rec_int;
      coRec += r.recoveries;
      unrec += r.funded_amnt - r.total_rec_prncp - r.recoveries;
    }
  }

  return {
    total_loans: n,
    total_loan_amount: round2(totalLoanAmnt),
    total_funded_exposure: round2(totalFunded),
    avg_loan_amount: round2(totalLoanAmnt / n),
    avg_int_rate: round4(sumRate / n),
    avg_fico_score: round4(sumFico / n),
    avg_dti: round4(sumDti / n),
    median_annual_inc: round2(computeMedian(incomes)),
    fully_paid_loans: fullyPaid,
    charged_off_loans: chargedOff,
    resolved_loans: resolved,
    active_loans: active,
    delinquent_active_loans: delinqActive,
    resolved_charge_off_rate: resolved > 0 ? round4((chargedOff / resolved) * 100) : 0,
    active_delinquency_rate: active > 0 ? round4((delinqActive / active) * 100) : 0,
    total_payments_received: round2(sumPymnt),
    total_principal_received: round2(sumPrncp),
    total_interest_received: round2(sumInt),
    total_recoveries: round2(sumRec),
    charged_off_exposure: round2(coExp),
    co_principal_recovered: round2(coPrn),
    co_interest_recovered: round2(coInt),
    co_recoveries: round2(coRec),
    recovery_rate_pct: coExp > 0 ? round4((coRec / coExp) * 100) : 0,
    estimated_unrecovered_principal: round2(unrec),
    estimated_net_loss_pct: coExp > 0 ? round4((unrec / coExp) * 100) : 0,
  };
}

export function aggregateByDimension(records, keyField, labelTransform) {
  const buckets = new Map();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const key = String(r[keyField] ?? '');
    if (!key) continue;

    let b = buckets.get(key);
    if (!b) {
      b = {
        key,
        label: labelTransform ? labelTransform(key) : key,
        total_loans: 0,
        resolved_loans: 0,
        active_loans: 0,
        charged_off_loans: 0,
        fully_paid_loans: 0,
        funded_exposure: 0,
        sum_rate: 0,
        sum_fico: 0,
        sum_dti: 0,
        charged_off_exposure: 0,
        co_principal_recovered: 0,
        co_interest_recovered: 0,
        total_recoveries: 0,
        estimated_loss: 0,
      };
      buckets.set(key, b);
    }

    b.total_loans++;
    b.funded_exposure += r.funded_amnt;
    b.sum_rate += r.int_rate;
    b.sum_fico += r.fico_score;
    b.sum_dti += r.dti;

    if (r.resolved_flag === 1) b.resolved_loans++;
    else b.active_loans++;

    if (r.loan_status === 'Fully Paid') b.fully_paid_loans++;
    else if (r.loan_status === 'Charged Off') {
      b.charged_off_loans++;
      b.charged_off_exposure += r.funded_amnt;
      b.co_principal_recovered += r.total_rec_prncp;
      b.co_interest_recovered += r.total_rec_int;
      b.total_recoveries += r.recoveries;
      b.estimated_loss += r.funded_amnt - r.total_rec_prncp - r.recoveries;
    }
  }

  const out = [];
  for (const b of buckets.values()) {
    out.push({
      key: b.key,
      label: b.label,
      total_loans: b.total_loans,
      resolved_loans: b.resolved_loans,
      active_loans: b.active_loans,
      charged_off_loans: b.charged_off_loans,
      fully_paid_loans: b.fully_paid_loans,
      funded_exposure: round2(b.funded_exposure),
      avg_loan_amount: b.total_loans > 0 ? round2(b.funded_exposure / b.total_loans) : 0,
      avg_int_rate: b.total_loans > 0 ? round2(b.sum_rate / b.total_loans) : 0,
      avg_fico: b.total_loans > 0 ? round2(b.sum_fico / b.total_loans) : 0,
      avg_dti: b.total_loans > 0 ? round2(b.sum_dti / b.total_loans) : 0,
      resolved_charge_off_rate:
        b.resolved_loans > 0 ? round2((b.charged_off_loans / b.resolved_loans) * 100) : 0,
      charged_off_exposure: round2(b.charged_off_exposure),
      co_principal_recovered: round2(b.co_principal_recovered),
      co_interest_recovered: round2(b.co_interest_recovered),
      total_recoveries: round2(b.total_recoveries),
      recovery_rate_pct:
        b.charged_off_exposure > 0
          ? round2((b.total_recoveries / b.charged_off_exposure) * 100)
          : 0,
      estimated_loss: round2(b.estimated_loss),
      estimated_net_loss_pct:
        b.charged_off_exposure > 0
          ? round2((b.estimated_loss / b.charged_off_exposure) * 100)
          : 0,
    });
  }

  const order = ORDER_MAPS[keyField];
  if (order) {
    out.sort((a, b) => {
      const ia = order.indexOf(a.key);
      const ib = order.indexOf(b.key);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }

  return out;
}

export function aggregateTimeline(records, granularity = 'month', dateField = 'last_payment_date') {
  const buckets = new Map();
  let missingCount = 0;

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const rawDate = r[dateField];
    if (!rawDate) {
      missingCount++;
      continue;
    }
    const period = granularity === 'year' ? rawDate.slice(0, 4) : rawDate.slice(0, 7);
    let b = buckets.get(period);
    if (!b) {
      b = {
        period,
        total_loans: 0,
        resolved_loans: 0,
        charged_off_loans: 0,
        funded_exposure: 0,
        charged_off_exposure: 0,
        estimated_loss: 0,
      };
      buckets.set(period, b);
    }
    b.total_loans++;
    b.funded_exposure += r.funded_amnt;
    if (r.resolved_flag === 1) b.resolved_loans++;
    if (r.loan_status === 'Charged Off') {
      b.charged_off_loans++;
      b.charged_off_exposure += r.funded_amnt;
      b.estimated_loss += r.funded_amnt - r.total_rec_prncp - r.recoveries;
    }
  }

  const series = Array.from(buckets.values())
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((b) => ({
      ...b,
      funded_exposure: round2(b.funded_exposure),
      charged_off_exposure: round2(b.charged_off_exposure),
      estimated_loss: round2(b.estimated_loss),
      resolved_charge_off_rate:
        b.resolved_loans > 0 ? round2((b.charged_off_loans / b.resolved_loans) * 100) : 0,
    }));

  return { series, missingCount };
}

export function computeLossMatrix(records) {
  const grades = ORDER_MAPS.grade;
  const purposeTotals = new Map();
  const cellMap = new Map();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (r.loan_status !== 'Charged Off') continue;
    const p = r.purpose;
    const g = r.grade;
    const loss = r.funded_amnt - r.total_rec_prncp - r.recoveries;
    const key = `${p}|${g}`;

    let cell = cellMap.get(key);
    if (!cell) {
      cell = { purpose: p, grade: g, loans: 0, exposure: 0, recoveries: 0, estimated_loss: 0 };
      cellMap.set(key, cell);
    }
    cell.loans++;
    cell.exposure += r.funded_amnt;
    cell.recoveries += r.recoveries;
    cell.estimated_loss += loss;

    let pt = purposeTotals.get(p);
    if (!pt) {
      pt = { purpose: p, label: formatPurpose(p), loans: 0, exposure: 0, estimated_loss: 0 };
      purposeTotals.set(p, pt);
    }
    pt.loans++;
    pt.exposure += r.funded_amnt;
    pt.estimated_loss += loss;
  }

  const rows = Array.from(purposeTotals.values()).sort(
    (a, b) => b.estimated_loss - a.estimated_loss,
  );
  const maxCellLoss = Math.max(
    1,
    ...Array.from(cellMap.values()).map((c) => c.estimated_loss),
  );

  return { grades, rows, cellMap, maxCellLoss };
}

export function computeWaterfall(kpis) {
  const exp = kpis.charged_off_exposure;
  const prn = kpis.co_principal_recovered;
  const rec = kpis.co_recoveries;
  const net = kpis.estimated_unrecovered_principal;

  return [
    {
      id: 'exposure',
      label: 'Original Charged-Off Exposure',
      value: exp,
      start: 0,
      end: exp,
      pctOfExposure: exp > 0 ? 100 : 0,
      type: 'total',
    },
    {
      id: 'principal',
      label: 'Principal Collected Before Default',
      value: -prn,
      start: exp - prn,
      end: exp,
      pctOfExposure: exp > 0 ? round2((prn / exp) * 100) : 0,
      type: 'positive',
    },
    {
      id: 'recoveries',
      label: 'Post-Charge-Off Recoveries',
      value: -rec,
      start: exp - prn - rec,
      end: exp - prn,
      pctOfExposure: exp > 0 ? round2((rec / exp) * 100) : 0,
      type: 'positive',
    },
    {
      id: 'unrecovered',
      label: 'Estimated Unrecovered Principal',
      value: net,
      start: 0,
      end: net,
      pctOfExposure: exp > 0 ? round2((net / exp) * 100) : 0,
      type: 'negative',
    },
  ];
}

export function computeComparison(kpisA, kpisB) {
  const metrics = [
    { key: 'total_loans', label: 'Total Loans', format: 'int', higherIsBetter: null },
    { key: 'total_funded_exposure', label: 'Funded Exposure', format: 'compactUsd', higherIsBetter: null },
    { key: 'avg_int_rate', label: 'Avg Interest Rate', format: 'pct', higherIsBetter: null },
    { key: 'avg_fico_score', label: 'Avg FICO Score', format: 'dec1', higherIsBetter: true },
    { key: 'resolved_charge_off_rate', label: 'Resolved Charge-Off Rate', format: 'pct', higherIsBetter: false },
    { key: 'charged_off_exposure', label: 'Charged-Off Exposure', format: 'compactUsd', higherIsBetter: false },
    { key: 'total_recoveries', label: 'Total Recoveries', format: 'compactUsd', higherIsBetter: true },
    { key: 'recovery_rate_pct', label: 'Recovery Rate', format: 'pct', higherIsBetter: true },
  ];

  return metrics.map((m) => {
    const a = kpisA[m.key] ?? 0;
    const b = kpisB[m.key] ?? 0;
    const absDiff = a - b;
    const pctDiff = b !== 0 ? ((a - b) / Math.abs(b)) * 100 : null;
    return { ...m, a, b, absDiff, pctDiff };
  });
}

export function generateDynamicInsights(kpis, byGrade, byPurpose, byFico, byState) {
  if (kpis.total_loans === 0) {
    return ['No loan records match the active filter selection. Reset or broaden one or more slicers to inspect portfolio risk.'];
  }

  const insights = [];
  const topExposureGrade = [...byGrade].sort((a, b) => b.charged_off_exposure - a.charged_off_exposure)[0];
  const topRateGrade = [...byGrade]
    .filter((g) => g.resolved_loans >= 5)
    .sort((a, b) => b.resolved_charge_off_rate - a.resolved_charge_off_rate)[0];

  if (topExposureGrade && topExposureGrade.charged_off_exposure > 0) {
    insights.push(
      `Grade ${topExposureGrade.key} contributes the largest charged-off exposure (${fmtCompactUsd(topExposureGrade.charged_off_exposure)}) in the selected slice (${topExposureGrade.resolved_charge_off_rate.toFixed(2)}% resolved charge-off rate).`,
    );
  }
  if (topRateGrade && (!topExposureGrade || topRateGrade.key !== topExposureGrade.key)) {
    insights.push(
      `Highest default propensity in segments with >=5 resolved loans appears in Grade ${topRateGrade.key} (${topRateGrade.resolved_charge_off_rate.toFixed(2)}%, n=${topRateGrade.total_loans.toLocaleString('en-US')}).`,
    );
  }

  const topLossPurpose = [...byPurpose].sort((a, b) => b.estimated_loss - a.estimated_loss)[0];
  const topRatePurpose = [...byPurpose]
    .filter((p) => p.resolved_loans >= 10)
    .sort((a, b) => b.resolved_charge_off_rate - a.resolved_charge_off_rate)[0];
  if (topLossPurpose && topLossPurpose.estimated_loss > 0 && topRatePurpose) {
    if (topLossPurpose.key === topRatePurpose.key) {
      insights.push(
        `${topLossPurpose.label} leads both default rate (${topRatePurpose.resolved_charge_off_rate.toFixed(2)}%) and estimated unrecovered loss (${fmtCompactUsd(topLossPurpose.estimated_loss)}).`,
      );
    } else {
      insights.push(
        `${topRatePurpose.label} carries the highest default rate (${topRatePurpose.resolved_charge_off_rate.toFixed(2)}%), while ${topLossPurpose.label} drives the largest absolute estimated loss (${fmtCompactUsd(topLossPurpose.estimated_loss)}).`,
      );
    }
  }

  const topState = [...byState]
    .filter((s) => s.resolved_loans >= 20)
    .sort((a, b) => b.resolved_charge_off_rate - a.resolved_charge_off_rate)[0];
  if (topState && kpis.charged_off_loans > 0) {
    insights.push(
      `Among states with >=20 resolved loans in this view, ${topState.key} shows the highest charge-off rate at ${topState.resolved_charge_off_rate.toFixed(2)}% (${topState.total_loans.toLocaleString('en-US')} loans).`,
    );
  }

  if (kpis.charged_off_exposure > 0) {
    insights.push(
      `Charged-off exposure totals ${fmtCompactUsd(kpis.charged_off_exposure)} with ${fmtCompactUsd(kpis.total_recoveries)} post-default recoveries (${kpis.recovery_rate_pct.toFixed(2)}% recovery rate) and ${fmtCompactUsd(kpis.estimated_unrecovered_principal)} estimated unrecovered principal.`,
    );
  }

  return insights;
}

export function buildCsvContent(rows, columns, filterContextLabel) {
  const esc = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const headerLines = [`# Active Filter Context: ${filterContextLabel || 'All Loans (Unfiltered)'}`];
  headerLines.push(columns.map((c) => esc(c.label)).join(','));
  for (const row of rows) {
    headerLines.push(columns.map((c) => esc(c.get ? c.get(row) : row[c.key])).join(','));
  }
  return headerLines.join('\r\n');
}

export function fmtInt(n) {
  return Math.round(n || 0).toLocaleString('en-US');
}

export function fmtUsd(n) {
  return '$' + (n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtUsdWhole(n) {
  return '$' + Math.round(n || 0).toLocaleString('en-US');
}

export function fmtCompactUsd(n) {
  const abs = Math.abs(n || 0);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function fmtPct(n, digits = 2) {
  return Number.isFinite(n) ? `${n.toFixed(digits)}%` : '—';
}

export function riskColorCss(rate) {
  if (!Number.isFinite(rate)) return 'var(--text-muted)';
  if (rate >= 30) return 'var(--severe)';
  if (rate >= 20) return 'var(--negative)';
  if (rate >= 15) return 'var(--warning)';
  if (rate >= 10) return 'var(--blue)';
  return 'var(--positive)';
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function round4(v) {
  return Math.round(v * 10000) / 10000;
}
