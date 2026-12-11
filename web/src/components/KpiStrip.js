/**
 * 8 Dynamic Filter-Aware KPI Cards with baseline deltas, formulas, and smooth value transitions.
 */

import { fmtCompactUsd, fmtInt, fmtPct, fmtUsdWhole } from '../data/metricsEngine.js';
import { escapeHtml, prefersReducedMotion } from '../utils/dom.js';

const KPI_SPECS = [
  {
    key: 'total_loans',
    label: 'Total Loans',
    accent: 'var(--accent)',
    decimals: 0,
    format: (v) => fmtInt(v),
    sub: (k) => `${fmtInt(k.resolved_loans)} resolved · ${fmtInt(k.active_loans)} active`,
    formula: 'COUNT(DISTINCT id) within active filter slice.',
    higherIsBetter: null,
  },
  {
    key: 'total_funded_exposure',
    label: 'Funded Exposure',
    accent: 'var(--accent-bright)',
    decimals: 2,
    format: (v) => fmtCompactUsd(v),
    sub: (k) => `Avg funded: ${fmtUsdWhole(k.avg_loan_amount)}`,
    formula: 'SUM(funded_amnt) across filtered loans (note: funded_amnt = loan_amnt across all 10k records).',
    higherIsBetter: null,
  },
  {
    key: 'avg_int_rate',
    label: 'Avg Interest Rate',
    accent: 'var(--blue)',
    decimals: 2,
    format: (v) => fmtPct(v, 2),
    sub: (k) => `Avg DTI: ${k.avg_dti.toFixed(2)}% · Med inc ${fmtCompactUsd(k.median_annual_inc)}`,
    formula: 'AVG(int_rate) unweighted mean across filtered loans.',
    higherIsBetter: null,
  },
  {
    key: 'avg_fico_score',
    label: 'Avg FICO Score',
    accent: 'var(--positive)',
    decimals: 1,
    format: (v) => (Number.isFinite(v) ? v.toFixed(1) : '—'),
    sub: (k) => (k.total_loans > 0 ? 'Unweighted mean midpoint score' : 'No matching loans'),
    formula: 'AVG(fico_score) midpoint of fico_range_low and fico_range_high.',
    higherIsBetter: true,
  },
  {
    key: 'resolved_charge_off_rate',
    label: 'Resolved Charge-Off Rate',
    accent: 'var(--negative)',
    decimals: 2,
    format: (v) => fmtPct(v, 2),
    sub: (k) => `${fmtInt(k.charged_off_loans)} / ${fmtInt(k.resolved_loans)} resolved`,
    formula: 'COUNT(Charged Off) / NULLIF(COUNT(Fully Paid OR Charged Off), 0) * 100.',
    higherIsBetter: false,
    deltaUnit: 'pp',
  },
  {
    key: 'charged_off_exposure',
    label: 'Charged-Off Exposure',
    accent: 'var(--severe)',
    decimals: 2,
    format: (v) => fmtCompactUsd(v),
    sub: (k) => `${fmtInt(k.charged_off_loans)} charged-off loans`,
    formula: 'SUM(funded_amnt WHERE loan_status = Charged Off).',
    higherIsBetter: null,
  },
  {
    key: 'total_recoveries',
    label: 'Total Recoveries',
    accent: 'var(--positive)',
    decimals: 2,
    format: (v) => fmtCompactUsd(v),
    sub: (k) => `Principal collected: ${fmtCompactUsd(k.co_principal_recovered)}`,
    formula: 'SUM(recoveries) post-charge-off recovery cash flows.',
    higherIsBetter: null,
  },
  {
    key: 'recovery_rate_pct',
    label: 'Recovery Rate',
    accent: 'var(--warning)',
    decimals: 2,
    format: (v) => fmtPct(v, 2),
    sub: (k) => `Net loss: ${fmtCompactUsd(k.estimated_unrecovered_principal)}`,
    formula: 'SUM(recoveries WHERE Charged Off) / NULLIF(SUM(funded_amnt WHERE Charged Off), 0) * 100.',
    higherIsBetter: true,
    deltaUnit: 'pp',
  },
];

export function renderKpiStrip(container, store) {
  let prevValues = {};
  let rafId = null;

  function formatDelta(spec, current, base) {
    if (base === undefined || base === null || current === 0 && base === 0) return '';
    const diff = current - base;
    if (Math.abs(diff) < 1e-6) return '<span class="kpi-delta" style="color:var(--text-muted);">= Baseline</span>';

    let text;
    if (spec.deltaUnit === 'pp') {
      text = `${diff > 0 ? '+' : ''}${diff.toFixed(2)} pp`;
    } else if (spec.key === 'avg_fico_score' || spec.key === 'avg_int_rate') {
      text = `${diff > 0 ? '+' : ''}${diff.toFixed(spec.decimals)}`;
    } else if (base !== 0) {
      const rel = ((current - base) / Math.abs(base)) * 100;
      text = `${rel > 0 ? '+' : ''}${rel.toFixed(1)}%`;
    } else {
      text = '';
    }

    let color = 'var(--text-secondary)';
    if (spec.higherIsBetter === true) color = diff > 0 ? 'var(--positive)' : 'var(--negative)';
    else if (spec.higherIsBetter === false) color = diff < 0 ? 'var(--positive)' : 'var(--negative)';

    return `<span class="kpi-delta tabular" style="color:${color};">${escapeHtml(text)} vs baseline</span>`;
  }

  function render() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    const { unfilteredKpis } = store.getDatasetInfo();
    const kpis = store.getAnalytics().kpis;
    const isFiltered = store.hasAnyActiveFilters();
    const targetValues = {};

    container.innerHTML = `
      <section class="kpi-grid" aria-label="Key Portfolio Risk Metrics">
        ${KPI_SPECS.map((spec) => {
          const val = kpis[spec.key] ?? 0;
          targetValues[spec.key] = val;
          const base = unfilteredKpis[spec.key] ?? 0;
          const displayStart = prevValues[spec.key] ?? val;

          return `
            <article class="kpi-card" style="border-top-color:${spec.accent};">
              <div class="kpi-label">
                <span>${escapeHtml(spec.label)}</span>
                <span
                  class="badge badge-muted"
                  style="padding:0 5px;font-size:10px;cursor:help;"
                  title="${escapeHtml(spec.formula)}"
                  aria-label="Formula for ${escapeHtml(spec.label)}: ${escapeHtml(spec.formula)}"
                >?</span>
              </div>
              <div class="kpi-value tabular" data-kpi-key="${spec.key}">
                ${kpis.total_loans === 0 ? '0' : escapeHtml(spec.format(displayStart))}
              </div>
              <div class="kpi-sub">${escapeHtml(spec.sub(kpis))}</div>
              ${isFiltered && kpis.total_loans > 0 ? formatDelta(spec, val, base) : ''}
            </article>
          `;
        }).join('')}
      </section>
    `;

    const reduce = prefersReducedMotion();
    const hasPrior = Object.keys(prevValues).length > 0;
    if (reduce || !hasPrior || kpis.total_loans === 0 || typeof requestAnimationFrame === 'undefined') {
      KPI_SPECS.forEach((spec) => {
        const el = container.querySelector(`[data-kpi-key="${spec.key}"]`);
        if (el) el.textContent = kpis.total_loans === 0 ? (spec.key.includes('rate') || spec.key.includes('fico') ? '—' : spec.format(0)) : spec.format(targetValues[spec.key]);
      });
      prevValues = targetValues;
      return;
    }

    const startTime = performance.now();
    const duration = 220;
    const startSnap = { ...prevValues };

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      for (const spec of KPI_SPECS) {
        const el = container.querySelector(`[data-kpi-key="${spec.key}"]`);
        if (!el) continue;
        const from = startSnap[spec.key] ?? targetValues[spec.key];
        const to = targetValues[spec.key];
        const cur = from + (to - from) * eased;
        el.textContent = spec.format(cur);
      }
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevValues = targetValues;
        rafId = null;
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  render();
  return () => render();
}
