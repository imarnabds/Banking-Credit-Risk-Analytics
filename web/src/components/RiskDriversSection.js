/**
 * Section 2: Risk Drivers (Subsections A–H)
 * Credit Grade + Subgrade, FICO + Avg FICO by Status, DTI + FICO x DTI matrix,
 * Purpose Default Rate vs Absolute Loss, Geographic Map & State Table,
 * Term 36m vs 60m + Status mix, Employment & Home Ownership, and Income Verification.
 */

import { ORDER_MAPS } from '../data/dataLoader.js';
import {
  computePortfolioKpis,
  fmtCompactUsd,
  fmtInt,
  fmtPct,
  riskColorCss,
} from '../data/metricsEngine.js';
import { escapeHtml } from '../utils/dom.js';
import { createAnalyticalTable } from './AnalyticalTable.js';
import { createUsMapChart } from './UsMapChart.js';

export function createRiskDriversSection(container, store, drawer) {
  let gradeMetric = 'resolved_charge_off_rate';
  let activeSubgradeInspect = null;
  let purposeSortKey = 'resolved_charge_off_rate'; // resolved_charge_off_rate | estimated_loss | funded_exposure
  let purposeTop = 'all';
  let showPurposeTable = false;
  let showGeoTable = false;

  function render() {
    const bundle = store.getAnalytics();
    const { totalCount } = store.getDatasetInfo();
    const state = store.getState();

    if (bundle.records.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3 class="section-title">No Matching Loan Records</h3>
          <p class="section-desc">0 of ${fmtInt(totalCount)} loans match the active filters.</p>
          <button type="button" class="btn btn-primary" id="driversEmptyResetBtn">Reset All Filters</button>
        </div>
      `;
      container.querySelector('#driversEmptyResetBtn')?.addEventListener('click', () => store.resetAllFilters());
      return;
    }

    const gradeBundle = store.getAnalytics('drivers_grade');
    const selectedGrade = state.crossFilter?.source === 'drivers_grade' ? state.crossFilter.criteria.grade : null;

    const ficoBundle = store.getAnalytics('drivers_fico');
    const selectedFico = state.crossFilter?.source === 'drivers_fico' ? state.crossFilter.criteria.fico_band : null;

    const dtiBundle = store.getAnalytics('drivers_dti');
    const selectedDti = state.crossFilter?.source === 'drivers_dti' ? state.crossFilter.criteria.dti_band : null;

    const purposeBundle = store.getAnalytics('drivers_purpose');
    const selectedPurpose = state.crossFilter?.source === 'drivers_purpose' ? state.crossFilter.criteria.purpose : null;

    const termBundle = store.getAnalytics('drivers_term');
    const selectedTerm = state.crossFilter?.source === 'drivers_term' ? String(state.crossFilter.criteria.term_months) : null;

    const homeBundle = store.getAnalytics('drivers_home');
    const selectedHome = state.crossFilter?.source === 'drivers_home' ? state.crossFilter.criteria.home_ownership : null;

    const empBundle = store.getAnalytics('drivers_emp');
    const selectedEmp = state.crossFilter?.source === 'drivers_emp' ? state.crossFilter.criteria.emp_length : null;

    const verifBundle = store.getAnalytics('drivers_verif');
    const selectedVerif = state.crossFilter?.source === 'drivers_verif' ? state.crossFilter.criteria.verification_status : null;

    // A: Inline subgrade panel when inspected or selected
    const inspectGrade = activeSubgradeInspect || selectedGrade;
    const subgradesForGrade = inspectGrade
      ? bundle.bySubGrade.filter((s) => s.key.startsWith(inspectGrade))
      : [];

    // B: Average FICO by loan status (from current filtered records)
    const ficoByStatus = bundle.byLoanStatus;

    // C: FICO x DTI cross matrix + high-DTI concentration (>= 30%)
    const highDtiCount = bundle.records.filter((r) => r.dti >= 30).length;
    const highDtiPct = (highDtiCount / bundle.records.length) * 100;
    const ficoBands = ORDER_MAPS.fico_band.filter((fb) => bundle.byFico.some((x) => x.key === fb));
    const dtiBands = ORDER_MAPS.dti_band;
    const ficoDtiCellMap = new Map();
    for (const d of dtiBands) {
      for (const f of ficoBands) {
        const recs = bundle.records.filter((r) => r.dti_band === d && r.fico_band === f);
        if (recs.length > 0) {
          const k = computePortfolioKpis(recs);
          ficoDtiCellMap.set(`${f}|${d}`, k);
        }
      }
    }

    // D: Purpose Risk (Rate vs Absolute Loss distinction)
    const sortedPurposes = [...purposeBundle.byPurpose].sort(
      (a, b) => (b[purposeSortKey] ?? 0) - (a[purposeSortKey] ?? 0),
    );
    const shownPurposes = purposeTop === 'all' ? sortedPurposes : sortedPurposes.slice(0, Number(purposeTop));
    const maxPurposeVal = Math.max(1, ...shownPurposes.map((p) => p[purposeSortKey] ?? 0));
    const highestRatePurpose = [...purposeBundle.byPurpose]
      .filter((p) => p.resolved_loans >= 10)
      .sort((a, b) => b.resolved_charge_off_rate - a.resolved_charge_off_rate)[0];
    const highestLossPurpose = [...purposeBundle.byPurpose].sort((a, b) => b.estimated_loss - a.estimated_loss)[0];

    // F: Term Status distribution
    const termStatusBreakdown = ['36', '60'].map((tm) => {
      const subset = bundle.records.filter((r) => String(r.term_months) === tm);
      const total = subset.length || 1;
      const paid = subset.filter((r) => r.loan_status === 'Fully Paid').length;
      const current = subset.filter((r) => r.loan_status === 'Current').length;
      const charged = subset.filter((r) => r.loan_status === 'Charged Off').length;
      const otherDelinq = subset.length - paid - current - charged;
      return {
        term: tm,
        count: subset.length,
        paidPct: (paid / total) * 100,
        currentPct: (current / total) * 100,
        delinqPct: (otherDelinq / total) * 100,
        chargedPct: (charged / total) * 100,
      };
    });

    container.innerHTML = `
      <div class="section-view">
        <div class="section-header">
          <div>
            <h2 class="section-title">Risk Drivers Analysis</h2>
            <p class="section-desc">
              Click any category bar or segment to cross-filter every other chart and KPI. Click again to clear, or use Drill-Down for deep inspection.
            </p>
          </div>
          ${
            state.crossFilter
              ? `<button type="button" class="btn btn-sm btn-primary" id="driversClearCrossBtn">Clear Chart Selection (${escapeHtml(state.crossFilter.label)}) ×</button>`
              : ''
          }
        </div>

        <!-- A. Credit Grade Risk -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">A. Credit Grade &amp; Subgrade Risk</h3>
              <p class="card-sub">Monotonic default and pricing progression across Grades A–G. Click a bar to cross-filter or inspect subgrades.</p>
            </div>
            <div class="chart-controls">
              <div class="seg-group">
                <button type="button" class="seg-btn ${gradeMetric === 'resolved_charge_off_rate' ? 'active' : ''}" data-dr-gr="resolved_charge_off_rate">Charge-Off Rate</button>
                <button type="button" class="seg-btn ${gradeMetric === 'charged_off_exposure' ? 'active' : ''}" data-dr-gr="charged_off_exposure">Charged-Off $</button>
                <button type="button" class="seg-btn ${gradeMetric === 'funded_exposure' ? 'active' : ''}" data-dr-gr="funded_exposure">Funded $</button>
                <button type="button" class="seg-btn ${gradeMetric === 'total_loans' ? 'active' : ''}" data-dr-gr="total_loans">Loan Count</button>
              </div>
            </div>
          </div>

          <div class="bar-list">
            ${(() => {
              const maxG = Math.max(1, ...gradeBundle.byGrade.map((g) => g[gradeMetric] ?? 0));
              return gradeBundle.byGrade
                .map((g) => {
                  const val = g[gradeMetric] ?? 0;
                  const pctW = (val / maxG) * 100;
                  const disp =
                    gradeMetric === 'resolved_charge_off_rate'
                      ? `${fmtPct(val)} (${fmtInt(g.charged_off_loans)}/${fmtInt(g.resolved_loans)} resolved)`
                      : gradeMetric === 'total_loans'
                        ? `${fmtInt(val)} loans · ${fmtPct(g.resolved_charge_off_rate)} default`
                        : `${fmtCompactUsd(val)} · ${fmtInt(g.total_loans)} loans`;
                  const color =
                    gradeMetric === 'resolved_charge_off_rate' || gradeMetric === 'charged_off_exposure'
                      ? riskColorCss(g.resolved_charge_off_rate)
                      : 'var(--accent)';
                  return `
                    <div class="bar-item ${selectedGrade === g.key ? 'selected' : ''}" data-dr-grade-bar="${g.key}">
                      <div class="bar-row-top">
                        <span><strong>${escapeHtml(g.label)}</strong> · Avg Rate ${g.avg_int_rate.toFixed(2)}% · FICO ${g.avg_fico.toFixed(0)}</span>
                        <span style="display:inline-flex;align-items:center;gap:8px;">
                          <span class="tabular" style="font-weight:600;">${escapeHtml(disp)}</span>
                          <button type="button" class="btn btn-sm" style="padding:2px 7px;font-size:11px;" data-dr-sub-btn="${g.key}">Subgrades</button>
                        </span>
                      </div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, pctW).toFixed(1)}%;background:${color};"></div></div>
                    </div>
                  `;
                })
                .join('');
            })()}
          </div>

          ${
            inspectGrade
              ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <strong style="font-size:13px;">Subgrade Progression inside Grade ${escapeHtml(inspectGrade)}</strong>
                    <span style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-sm" id="openSubDrawerBtn">Open Full Subgrade Drawer</button>
                      ${activeSubgradeInspect ? '<button type="button" class="btn btn-sm" id="closeInlineSubBtn">Hide</button>' : ''}
                    </span>
                  </div>
                  <div class="table-scroll">
                    <table class="data-table">
                      <thead>
                        <tr><th>Subgrade</th><th class="num">Loans</th><th class="num">Funded Exp</th><th class="num">Avg Rate</th><th class="num">Default Rate</th><th class="num">Est. Loss</th></tr>
                      </thead>
                      <tbody>
                        ${subgradesForGrade
                          .map(
                            (sg) => `
                          <tr>
                            <td><strong>${escapeHtml(sg.key)}</strong></td>
                            <td class="num">${fmtInt(sg.total_loans)}</td>
                            <td class="num">${fmtCompactUsd(sg.funded_exposure)}</td>
                            <td class="num">${fmtPct(sg.avg_int_rate)}</td>
                            <td class="num" style="color:${riskColorCss(sg.resolved_charge_off_rate)};font-weight:700;">${fmtPct(sg.resolved_charge_off_rate)}</td>
                            <td class="num">${fmtCompactUsd(sg.estimated_loss)}</td>
                          </tr>`,
                          )
                          .join('')}
                      </tbody>
                    </table>
                  </div>
                </div>`
              : ''
          }
        </article>

        <!-- B. FICO Risk + C. DTI Risk -->
        <div class="grid-2">
          <article class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">B. FICO Band Risk &amp; Score by Loan Status</h3>
                <p class="card-sub">Click a FICO band to cross-filter. Includes Average FICO across active &amp; resolved statuses.</p>
              </div>
            </div>
            <div class="bar-list">
              ${(() => {
                const maxF = Math.max(1, ...ficoBundle.byFico.map((f) => f.resolved_charge_off_rate));
                return ficoBundle.byFico
                  .map(
                    (f) => `
                  <div class="bar-item ${selectedFico === f.key ? 'selected' : ''}" data-dr-fico-bar="${escapeHtml(f.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(f.label)}</strong> · ${fmtInt(f.total_loans)} loans (${fmtCompactUsd(f.funded_exposure)})</span>
                      <span class="tabular" style="font-weight:700;color:${riskColorCss(f.resolved_charge_off_rate)};">${fmtPct(f.resolved_charge_off_rate)}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, (f.resolved_charge_off_rate / maxF) * 100).toFixed(1)}%;background:${riskColorCss(f.resolved_charge_off_rate)};"></div></div>
                  </div>`,
                  )
                  .join('');
              })()}
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle);">
              <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Average FICO Score by Loan Status</div>
              <div class="table-scroll">
                <table class="data-table">
                  <thead><tr><th>Status</th><th class="num">Loans</th><th class="num">Avg FICO</th><th class="num">Avg Rate</th></tr></thead>
                  <tbody>
                    ${ficoByStatus
                      .map(
                        (s) => `
                      <tr>
                        <td>${escapeHtml(s.key)}</td>
                        <td class="num">${fmtInt(s.total_loans)}</td>
                        <td class="num"><strong>${s.avg_fico.toFixed(1)}</strong></td>
                        <td class="num">${fmtPct(s.avg_int_rate)}</td>
                      </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </article>

          <article class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">C. DTI Band Risk &amp; FICO × DTI Comparison</h3>
                <p class="card-sub">
                  High-DTI borrowers (&ge;30%): <strong>${fmtInt(highDtiCount)}</strong> loans (${highDtiPct.toFixed(1)}% of view). Click a DTI band to cross-filter.
                </p>
              </div>
            </div>
            <div class="bar-list">
              ${(() => {
                const maxD = Math.max(1, ...dtiBundle.byDti.map((d) => d.resolved_charge_off_rate));
                return dtiBundle.byDti
                  .map(
                    (d) => `
                  <div class="bar-item ${selectedDti === d.key ? 'selected' : ''}" data-dr-dti-bar="${escapeHtml(d.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(d.label)}</strong> · ${fmtInt(d.total_loans)} loans</span>
                      <span style="display:inline-flex;align-items:center;gap:8px;">
                        <span class="tabular" style="font-weight:700;color:${riskColorCss(d.resolved_charge_off_rate)};">${fmtPct(d.resolved_charge_off_rate)}</span>
                        <button type="button" class="btn btn-sm" style="padding:2px 7px;font-size:11px;" data-dr-dti-drill="${escapeHtml(d.key)}">FICO Mix</button>
                      </span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, (d.resolved_charge_off_rate / maxD) * 100).toFixed(1)}%;background:${riskColorCss(d.resolved_charge_off_rate)};"></div></div>
                  </div>`,
                  )
                  .join('');
              })()}
            </div>

            <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle);">
              <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Resolved Default Rate: FICO Band × DTI Band</div>
              <div class="table-scroll">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>DTI Band</th>
                      ${ficoBands.map((fb) => `<th class="num">${escapeHtml(fb)}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${dtiBands
                      .map(
                        (db) => `
                      <tr>
                        <td><strong>${escapeHtml(db)}%</strong></td>
                        ${ficoBands
                          .map((fb) => {
                            const cell = ficoDtiCellMap.get(`${fb}|${db}`);
                            if (!cell) return '<td class="num" style="color:var(--text-muted);">—</td>';
                            return `<td class="num" style="color:${riskColorCss(cell.resolved_charge_off_rate)};font-weight:600;" title="${fmtInt(cell.total_loans)} loans">${fmtPct(cell.resolved_charge_off_rate, 1)} <span style="font-size:10px;color:var(--text-muted);font-weight:400;">(${fmtInt(cell.total_loans)})</span></td>`;
                          })
                          .join('')}
                      </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </article>
        </div>

        <!-- D. Loan Purpose Risk -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">D. Loan Purpose Risk: Default Rate vs. Absolute Dollar Loss</h3>
              <p class="card-sub">Highest default propensity and largest total dollar loss frequently diverge across purposes.</p>
            </div>
            <div class="chart-controls">
              <div class="seg-group">
                <button type="button" class="seg-btn ${purposeSortKey === 'resolved_charge_off_rate' ? 'active' : ''}" data-dp-sort="resolved_charge_off_rate">Default Rate</button>
                <button type="button" class="seg-btn ${purposeSortKey === 'estimated_loss' ? 'active' : ''}" data-dp-sort="estimated_loss">Absolute Loss $</button>
                <button type="button" class="seg-btn ${purposeSortKey === 'funded_exposure' ? 'active' : ''}" data-dp-sort="funded_exposure">Funded Exposure</button>
              </div>
              <div class="seg-group">
                <button type="button" class="seg-btn ${purposeTop === '5' ? 'active' : ''}" data-dp-top="5">Top 5</button>
                <button type="button" class="seg-btn ${purposeTop === 'all' ? 'active' : ''}" data-dp-top="all">All</button>
              </div>
              <button type="button" class="btn btn-sm" id="dpTableToggle">${showPurposeTable ? 'Hide Table' : 'Table'}</button>
            </div>
          </div>

          ${
            highestRatePurpose && highestLossPurpose
              ? `<div class="insight-banner" style="margin-bottom:12px;">
                  <div>
                    <strong>Rate vs. Scale Distinction:</strong>
                    ${escapeHtml(highestRatePurpose.label)} exhibits the highest default rate (<strong>${fmtPct(highestRatePurpose.resolved_charge_off_rate)}</strong>, ${fmtInt(highestRatePurpose.total_loans)} loans), whereas
                    ${escapeHtml(highestLossPurpose.label)} generates the largest absolute estimated loss (<strong>${fmtCompactUsd(highestLossPurpose.estimated_loss)}</strong> across ${fmtInt(highestLossPurpose.charged_off_loans)} charged-off loans).
                  </div>
                </div>`
              : ''
          }

          <div class="bar-list">
            ${shownPurposes
              .map((p) => {
                const val = p[purposeSortKey] ?? 0;
                const wPct = (val / maxPurposeVal) * 100;
                const disp =
                  purposeSortKey === 'resolved_charge_off_rate'
                    ? `${fmtPct(p.resolved_charge_off_rate)} · Est. Loss ${fmtCompactUsd(p.estimated_loss)}`
                    : `${fmtCompactUsd(val)} · Default ${fmtPct(p.resolved_charge_off_rate)}`;
                const fill =
                  purposeSortKey === 'resolved_charge_off_rate'
                    ? riskColorCss(p.resolved_charge_off_rate)
                    : purposeSortKey === 'estimated_loss'
                      ? 'var(--negative)'
                      : 'var(--accent)';
                return `
                  <div class="bar-item ${selectedPurpose === p.key ? 'selected' : ''}" data-dr-purpose-bar="${escapeHtml(p.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(p.label)}</strong> · ${fmtInt(p.total_loans)} loans (${fmtCompactUsd(p.funded_exposure)})</span>
                      <span style="display:inline-flex;align-items:center;gap:8px;">
                        <span class="tabular" style="font-weight:600;">${escapeHtml(disp)}</span>
                        <button type="button" class="btn btn-sm" style="padding:2px 7px;font-size:11px;" data-dr-purpose-drill="${escapeHtml(p.key)}">Grade Mix</button>
                      </span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, wPct).toFixed(1)}%;background:${fill};"></div></div>
                  </div>`;
              })
              .join('')}
          </div>
          <div id="dpTableMount" class="${showPurposeTable ? '' : 'hidden'}" style="margin-top:12px;"></div>
        </article>

        <!-- E. Geographic Risk -->
        <div id="driversMapMount"></div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn btn-sm" id="driversGeoTableToggle">
            ${showGeoTable ? 'Hide Complete State Risk Table' : 'Show Complete State Risk Table'}
          </button>
        </div>
        <div id="driversGeoTableMount" class="${showGeoTable ? '' : 'hidden'} card"></div>

        <!-- F. Loan Term & H. Income Verification -->
        <div class="grid-2">
          <article class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">F. Loan Term Risk (36 vs. 60 Months)</h3>
                <p class="card-sub">Click a term card to cross-filter portfolio</p>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
              ${termBundle.byTerm
                .map((t) => {
                  const stMix = termStatusBreakdown.find((x) => x.term === t.key);
                  const isSel = selectedTerm === t.key;
                  return `
                    <div class="card ${isSel ? 'selected' : ''}" style="padding:12px;cursor:pointer;${isSel ? 'border-color:var(--accent);background:var(--accent-soft);' : ''}" data-dr-term-card="${t.key}">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong>${escapeHtml(t.label)}</strong>
                        <span class="badge ${t.resolved_charge_off_rate >= 25 ? 'badge-neg' : 'badge-pos'}">${fmtPct(t.resolved_charge_off_rate)} default</span>
                      </div>
                      <div style="margin-top:8px;font-size:12px;display:grid;grid-template-columns:auto auto;gap:3px 10px;" class="tabular">
                        <span style="color:var(--text-secondary);">Loans:</span><strong>${fmtInt(t.total_loans)}</strong>
                        <span style="color:var(--text-secondary);">Funded Exposure:</span><strong>${fmtCompactUsd(t.funded_exposure)}</strong>
                        <span style="color:var(--text-secondary);">Avg Interest Rate:</span><strong>${fmtPct(t.avg_int_rate)}</strong>
                        <span style="color:var(--text-secondary);">Recovery Rate:</span><strong>${fmtPct(t.recovery_rate_pct)}</strong>
                      </div>
                      ${
                        stMix
                          ? `<div style="margin-top:8px;">
                              <div style="display:flex;height:8px;border-radius:999px;overflow:hidden;background:var(--bg-secondary);">
                                <div style="width:${stMix.paidPct.toFixed(1)}%;background:var(--positive);" title="Fully Paid: ${stMix.paidPct.toFixed(1)}%"></div>
                                <div style="width:${stMix.currentPct.toFixed(1)}%;background:var(--blue);" title="Current: ${stMix.currentPct.toFixed(1)}%"></div>
                                <div style="width:${stMix.delinqPct.toFixed(1)}%;background:var(--warning);" title="Active Delinquency: ${stMix.delinqPct.toFixed(1)}%"></div>
                                <div style="width:${stMix.chargedPct.toFixed(1)}%;background:var(--negative);" title="Charged Off: ${stMix.chargedPct.toFixed(1)}%"></div>
                              </div>
                              <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-top:3px;">
                                <span>Paid ${stMix.paidPct.toFixed(0)}%</span>
                                <span>Cur ${stMix.currentPct.toFixed(0)}%</span>
                                <span>CO ${stMix.chargedPct.toFixed(0)}%</span>
                              </div>
                            </div>`
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>
          </article>

          <article class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">H. Income Verification Risk</h3>
                <p class="card-sub">Click a verification tier to cross-filter portfolio</p>
              </div>
            </div>
            <div class="bar-list">
              ${(() => {
                const maxV = Math.max(1, ...verifBundle.byVerification.map((v) => v.resolved_charge_off_rate));
                return verifBundle.byVerification
                  .map(
                    (v) => `
                  <div class="bar-item ${selectedVerif === v.key ? 'selected' : ''}" data-dr-verif-bar="${escapeHtml(v.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(v.label)}</strong> · ${fmtInt(v.total_loans)} loans (${fmtCompactUsd(v.funded_exposure)})</span>
                      <span class="tabular" style="font-weight:700;color:${riskColorCss(v.resolved_charge_off_rate)};">${fmtPct(v.resolved_charge_off_rate)}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, (v.resolved_charge_off_rate / maxV) * 100).toFixed(1)}%;background:${riskColorCss(v.resolved_charge_off_rate)};"></div></div>
                  </div>`,
                  )
                  .join('');
              })()}
            </div>
            <div class="insight-note">
              Methodological note: Higher observed default rates among verified segments reflect risk-based underwriting selection (higher-risk or larger-balance loans are routed to verification) rather than a causal effect of verification.
            </div>
          </article>
        </div>

        <!-- G. Home Ownership & Employment Length Risk -->
        <div class="grid-2">
          <article class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">G1. Home Ownership Risk</h3>
                <p class="card-sub">Charge-off rate and funded exposure by housing status (click to cross-filter)</p>
              </div>
            </div>
            <div class="bar-list">
              ${(() => {
                const maxH = Math.max(1, ...homeBundle.byHomeOwnership.map((h) => h.resolved_charge_off_rate));
                return homeBundle.byHomeOwnership
                  .map(
                    (h) => `
                  <div class="bar-item ${selectedHome === h.key ? 'selected' : ''}" data-dr-home-bar="${escapeHtml(h.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(h.label)}</strong> · ${fmtInt(h.total_loans)} loans (${fmtCompactUsd(h.funded_exposure)}) · FICO ${h.avg_fico.toFixed(0)}</span>
                      <span class="tabular" style="font-weight:700;color:${riskColorCss(h.resolved_charge_off_rate)};">${fmtPct(h.resolved_charge_off_rate)}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, (h.resolved_charge_off_rate / maxH) * 100).toFixed(1)}%;background:${riskColorCss(h.resolved_charge_off_rate)};"></div></div>
                  </div>`,
                  )
                  .join('');
              })()}
            </div>
          </article>

          <article class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">G2. Employment Length Risk</h3>
                <p class="card-sub">Borrower tenure tiers across the portfolio (click any tenure to cross-filter)</p>
              </div>
            </div>
            <div class="bar-list">
              ${(() => {
                const maxE = Math.max(1, ...empBundle.byEmpLength.map((e) => e.resolved_charge_off_rate));
                return empBundle.byEmpLength
                  .map(
                    (e) => `
                  <div class="bar-item ${selectedEmp === e.key ? 'selected' : ''}" data-dr-emp-bar="${escapeHtml(e.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(e.label)}</strong> · ${fmtInt(e.total_loans)} loans (${fmtCompactUsd(e.funded_exposure)})</span>
                      <span class="tabular" style="font-weight:700;color:${riskColorCss(e.resolved_charge_off_rate)};">${fmtPct(e.resolved_charge_off_rate)}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, (e.resolved_charge_off_rate / maxE) * 100).toFixed(1)}%;background:${riskColorCss(e.resolved_charge_off_rate)};"></div></div>
                  </div>`,
                  )
                  .join('');
              })()}
            </div>
          </article>
        </div>
      </div>
    `;

    // Wire events
    container.querySelector('#driversClearCrossBtn')?.addEventListener('click', () => store.setCrossFilter(null));

    container.querySelectorAll('[data-dr-gr]').forEach((b) =>
      b.addEventListener('click', () => { gradeMetric = b.getAttribute('data-dr-gr'); render(); }),
    );
    container.querySelectorAll('[data-dr-grade-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const g = el.getAttribute('data-dr-grade-bar');
        store.setCrossFilter({ source: 'drivers_grade', label: `Grade = ${g}`, criteria: { grade: g } });
      }),
    );
    container.querySelectorAll('[data-dr-sub-btn]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        activeSubgradeInspect = btn.getAttribute('data-dr-sub-btn');
        render();
      }),
    );
    container.querySelector('#openSubDrawerBtn')?.addEventListener('click', () => {
      if (inspectGrade) drawer.openGrade(inspectGrade);
    });
    container.querySelector('#closeInlineSubBtn')?.addEventListener('click', () => {
      activeSubgradeInspect = null;
      render();
    });

    container.querySelectorAll('[data-dr-fico-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const f = el.getAttribute('data-dr-fico-bar');
        store.setCrossFilter({ source: 'drivers_fico', label: `FICO = ${f}`, criteria: { fico_band: f } });
      }),
    );
    container.querySelectorAll('[data-dr-dti-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const d = el.getAttribute('data-dr-dti-bar');
        store.setCrossFilter({ source: 'drivers_dti', label: `DTI = ${d}%`, criteria: { dti_band: d } });
      }),
    );
    container.querySelectorAll('[data-dr-dti-drill]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        drawer.openDti(btn.getAttribute('data-dr-dti-drill'));
      }),
    );

    container.querySelectorAll('[data-dp-sort]').forEach((b) =>
      b.addEventListener('click', () => { purposeSortKey = b.getAttribute('data-dp-sort'); render(); }),
    );
    container.querySelectorAll('[data-dp-top]').forEach((b) =>
      b.addEventListener('click', () => { purposeTop = b.getAttribute('data-dp-top'); render(); }),
    );
    container.querySelector('#dpTableToggle')?.addEventListener('click', () => { showPurposeTable = !showPurposeTable; render(); });
    container.querySelectorAll('[data-dr-purpose-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const p = el.getAttribute('data-dr-purpose-bar');
        const row = purposeBundle.byPurpose.find((x) => x.key === p);
        store.setCrossFilter({ source: 'drivers_purpose', label: `Purpose = ${row?.label || p}`, criteria: { purpose: p } });
      }),
    );
    container.querySelectorAll('[data-dr-purpose-drill]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        drawer.openPurpose(btn.getAttribute('data-dr-purpose-drill'));
      }),
    );

    container.querySelectorAll('[data-dr-term-card]').forEach((el) =>
      el.addEventListener('click', () => {
        const t = el.getAttribute('data-dr-term-card');
        store.setCrossFilter({ source: 'drivers_term', label: `Term = ${t} months`, criteria: { term_months: t } });
      }),
    );
    container.querySelectorAll('[data-dr-verif-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const v = el.getAttribute('data-dr-verif-bar');
        store.setCrossFilter({ source: 'drivers_verif', label: `Verification = ${v}`, criteria: { verification_status: v } });
      }),
    );
    container.querySelectorAll('[data-dr-home-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const h = el.getAttribute('data-dr-home-bar');
        store.setCrossFilter({ source: 'drivers_home', label: `Home = ${h}`, criteria: { home_ownership: h } });
      }),
    );
    container.querySelectorAll('[data-dr-emp-bar]').forEach((el) =>
      el.addEventListener('click', () => {
        const em = el.getAttribute('data-dr-emp-bar');
        store.setCrossFilter({ source: 'drivers_emp', label: `Emp = ${em}`, criteria: { emp_length: em } });
      }),
    );

    container.querySelector('#driversGeoTableToggle')?.addEventListener('click', () => {
      showGeoTable = !showGeoTable;
      render();
    });

    if (showPurposeTable) {
      createAnalyticalTable(container.querySelector('#dpTableMount'), {
        rows: sortedPurposes,
        compactHeader: true,
        exportFilename: 'risk_drivers_purpose.csv',
        filterContextSummary: store.getFilterContextSummary(),
        columns: [
          { key: 'label', label: 'Purpose' },
          { key: 'total_loans', label: 'Loans', numeric: true, render: (r) => fmtInt(r.total_loans) },
          { key: 'funded_exposure', label: 'Funded Exp', numeric: true, render: (r) => fmtCompactUsd(r.funded_exposure) },
          { key: 'resolved_charge_off_rate', label: 'Default Rate', numeric: true, render: (r) => fmtPct(r.resolved_charge_off_rate) },
          { key: 'charged_off_exposure', label: 'Charged-Off Exp', numeric: true, render: (r) => fmtCompactUsd(r.charged_off_exposure) },
          { key: 'estimated_loss', label: 'Est. Net Loss', numeric: true, render: (r) => fmtCompactUsd(r.estimated_loss) },
        ],
      });
    }

    const mapMount = container.querySelector('#driversMapMount');
    if (mapMount) {
      createUsMapChart(mapMount, store, {
        onInspectState: (stateCode) => drawer.openState(stateCode),
      });
    }

    if (showGeoTable) {
      createAnalyticalTable(container.querySelector('#driversGeoTableMount'), {
        title: 'Complete State Risk Breakdown',
        subtitle: 'Click any state row to inspect full credit grade and purpose composition',
        rows: bundle.byState,
        defaultSortKey: 'funded_exposure',
        exportFilename: 'risk_drivers_states.csv',
        filterContextSummary: store.getFilterContextSummary(),
        onRowClick: (row) => drawer.openState(row.key),
        columns: [
          { key: 'key', label: 'State' },
          { key: 'total_loans', label: 'Loans', numeric: true, render: (r) => fmtInt(r.total_loans) },
          { key: 'funded_exposure', label: 'Funded Exp', numeric: true, render: (r) => fmtCompactUsd(r.funded_exposure) },
          { key: 'avg_int_rate', label: 'Avg Rate', numeric: true, render: (r) => fmtPct(r.avg_int_rate) },
          { key: 'resolved_charge_off_rate', label: 'Default Rate', numeric: true, render: (r) => fmtPct(r.resolved_charge_off_rate) },
          { key: 'charged_off_exposure', label: 'Charged-Off Exp', numeric: true, render: (r) => fmtCompactUsd(r.charged_off_exposure) },
          { key: 'total_recoveries', label: 'Recoveries', numeric: true, render: (r) => fmtCompactUsd(r.total_recoveries) },
          { key: 'recovery_rate_pct', label: 'Recovery Rate', numeric: true, render: (r) => fmtPct(r.recovery_rate_pct) },
        ],
      });
    }
  }

  render();
  return () => render();
}
