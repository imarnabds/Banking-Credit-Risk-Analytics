/**
 * Section 1: Executive Overview
 * Dynamic insights, lifecycle time-series (month/year), grade composition combo chart with controls & table,
 * loan status mix, purpose contribution, interactive US map, and side-by-side portfolio comparison.
 */

import {
  buildCsvContent,
  computeComparison,
  computePortfolioKpis,
  fmtCompactUsd,
  fmtInt,
  fmtPct,
  riskColorCss,
} from '../data/metricsEngine.js';
import { escapeHtml, downloadTextFile } from '../utils/dom.js';
import { createAnalyticalTable } from './AnalyticalTable.js';
import { createUsMapChart } from './UsMapChart.js';

export function createOverviewSection(container, store, drawer) {
  let timeGranularity = 'month';
  let timeMetric = 'total_loans'; // total_loans | funded_exposure | resolved_charge_off_rate
  let timeChartType = 'line'; // line | bar
  let showTimeLabels = false;
  let showTimeTable = false;

  let gradeMode = 'rate'; // rate | share
  let gradeView = 'combo'; // combo | bars
  let showGradeLabels = true;
  let showGradeLegend = true;
  let showGradeTable = false;

  let purposeLimit = '10'; // 5 | 10 | all
  let purposeMetric = 'funded_exposure'; // funded_exposure | total_loans | resolved_charge_off_rate
  let purposeValueType = 'abs'; // abs | pct
  let showPurposeTable = false;

  let compareMode = 'baseline'; // baseline | grades | years
  let compareGradeA = 'A';
  let compareGradeB = 'C';

  function renderTimelineSvg(series) {
    if (!series || series.length === 0) {
      return '<p class="card-sub">No non-null payment activity dates in this filter selection.</p>';
    }

    const w = 720;
    const h = 230;
    const padL = 56;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const vals = series.map((d) => d[timeMetric] ?? 0);
    const maxVal = Math.max(1, ...vals);
    const minVal = 0;

    const formatVal = (v) => {
      if (timeMetric === 'funded_exposure') return fmtCompactUsd(v);
      if (timeMetric === 'resolved_charge_off_rate') return `${v.toFixed(1)}%`;
      return fmtInt(v);
    };

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      val: minVal + t * (maxVal - minVal),
      y: padT + innerH - t * innerH,
    }));

    const xStep = series.length > 1 ? innerW / (series.length - 1) : innerW / 2;
    const labelEvery = Math.max(1, Math.ceil(series.length / 8));

    let shapeMarkup = '';
    if (timeChartType === 'bar') {
      const barW = Math.max(4, innerW / series.length - 3);
      shapeMarkup = series
        .map((d, i) => {
          const val = d[timeMetric] ?? 0;
          const barH = ((val - minVal) / (maxVal - minVal || 1)) * innerH;
          const x = padL + (i / series.length) * innerW + 1.5;
          const y = padT + innerH - barH;
          return `
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, barH).toFixed(1)}" rx="2" fill="var(--accent)" opacity="0.88">
              <title>${escapeHtml(d.period)}: ${escapeHtml(formatVal(val))} (${fmtInt(d.total_loans)} loans)</title>
            </rect>
            ${showTimeLabels && (series.length <= 16 || i % labelEvery === 0) ? `<text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(11, y - 4).toFixed(1)}" text-anchor="middle" font-size="9" fill="var(--text-secondary)">${escapeHtml(formatVal(val))}</text>` : ''}
          `;
        })
        .join('');
    } else {
      const pts = series.map((d, i) => {
        const val = d[timeMetric] ?? 0;
        const x = padL + (series.length > 1 ? i * xStep : innerW / 2);
        const y = padT + innerH - ((val - minVal) / (maxVal - minVal || 1)) * innerH;
        return { x, y, val, d };
      });
      const linePath = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const areaPath =
        pts.length > 1
          ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${padT + innerH} L ${pts[0].x.toFixed(1)} ${padT + innerH} Z`
          : '';
      shapeMarkup = `
        ${areaPath ? `<path d="${areaPath}" fill="var(--accent-soft)" />` : ''}
        ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.3" stroke-linejoin="round" />` : ''}
        ${pts
          .map(
            (p, idx) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="var(--accent-bright)" stroke="var(--bg-card)" stroke-width="1.2">
            <title>${escapeHtml(p.d.period)}: ${escapeHtml(formatVal(p.val))} (${fmtInt(p.d.total_loans)} loans, ${fmtPct(p.d.resolved_charge_off_rate)} default)</title>
          </circle>
          ${showTimeLabels && (series.length <= 14 || idx % labelEvery === 0) ? `<text x="${p.x.toFixed(1)}" y="${Math.max(11, p.y - 7).toFixed(1)}" text-anchor="middle" font-size="9" fill="var(--text-secondary)">${escapeHtml(formatVal(p.val))}</text>` : ''}
        `,
          )
          .join('')}
      `;
    }

    const xLabels = series
      .map((d, i) => {
        if (i !== 0 && i !== series.length - 1 && i % labelEvery !== 0) return '';
        const x =
          timeChartType === 'bar'
            ? padL + ((i + 0.5) / series.length) * innerW
            : padL + (series.length > 1 ? i * xStep : innerW / 2);
        return `<text x="${x.toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${escapeHtml(d.period)}</text>`;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Portfolio activity timeline by last payment date">
        ${yTicks
          .map(
            (t) => `
          <line x1="${padL}" y1="${t.y.toFixed(1)}" x2="${w - padR}" y2="${t.y.toFixed(1)}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
          <text x="${padL - 8}" y="${(t.y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)" class="tabular">${escapeHtml(formatVal(t.val))}</text>`,
          )
          .join('')}
        ${shapeMarkup}
        ${xLabels}
      </svg>
    `;
  }

  function renderGradeComboSvg(byGrade, totalLoans, selectedGrade) {
    if (!byGrade || byGrade.length === 0) return '<p class="card-sub">No grade records in current filter.</p>';
    const w = 640;
    const h = 235;
    const padL = 50;
    const padR = 46;
    const padT = 20;
    const padB = 34;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const maxVol = Math.max(
      1,
      ...byGrade.map((g) => (gradeMode === 'share' ? (g.total_loans / (totalLoans || 1)) * 100 : g.funded_exposure)),
    );
    const maxRate = Math.max(10, ...byGrade.map((g) => g.resolved_charge_off_rate));
    const slotW = innerW / byGrade.length;
    const barW = Math.min(48, slotW * 0.56);

    const ratePts = byGrade.map((g, i) => {
      const x = padL + i * slotW + slotW / 2;
      const y = padT + innerH - (g.resolved_charge_off_rate / (maxRate * 1.15)) * innerH;
      return { x, y, g };
    });

    const rateLine = ratePts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Grade exposure and resolved charge-off rate combo chart">
        ${[0, 0.5, 1]
          .map((t) => {
            const y = padT + innerH - t * innerH;
            const leftVal =
              gradeMode === 'share' ? `${(t * maxVol).toFixed(0)}%` : fmtCompactUsd(t * maxVol);
            const rightVal = `${(t * maxRate * 1.15).toFixed(0)}%`;
            return `
              <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
              <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)">${escapeHtml(leftVal)}</text>
              <text x="${w - padR + 6}" y="${(y + 3).toFixed(1)}" text-anchor="start" font-size="10" fill="var(--negative)">${escapeHtml(rightVal)}</text>
            `;
          })
          .join('')}

        ${byGrade
          .map((g, i) => {
            const v = gradeMode === 'share' ? (g.total_loans / (totalLoans || 1)) * 100 : g.funded_exposure;
            const bh = (v / (maxVol || 1)) * innerH;
            const x = padL + i * slotW + (slotW - barW) / 2;
            const y = padT + innerH - bh;
            const active = selectedGrade === g.key;
            const dimmed = selectedGrade && !active;
            return `
              <g data-overview-grade="${g.key}" style="cursor:pointer;opacity:${dimmed ? '0.45' : '1'};">
                <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="4" fill="${active ? 'var(--accent-bright)' : 'var(--blue)'}" opacity="0.82">
                  <title>Grade ${g.key}: ${fmtInt(g.total_loans)} loans, ${fmtCompactUsd(g.funded_exposure)} funded, ${fmtPct(g.resolved_charge_off_rate)} charge-off</title>
                </rect>
                <text x="${(x + barW / 2).toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-primary)">${escapeHtml(g.key)}</text>
              </g>
            `;
          })
          .join('')}

        ${ratePts.length > 1 ? `<path d="${rateLine}" fill="none" stroke="var(--negative)" stroke-width="2.4" />` : ''}
        ${ratePts
          .map(
            (p) => `
          <g data-overview-grade="${p.g.key}" style="cursor:pointer;">
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="var(--negative)" stroke="var(--bg-card)" stroke-width="1.5" />
            ${showGradeLabels ? `<text x="${p.x.toFixed(1)}" y="${Math.max(12, p.y - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--negative)">${p.g.resolved_charge_off_rate.toFixed(1)}%</text>` : ''}
          </g>
        `,
          )
          .join('')}
      </svg>
    `;
  }

  function render() {
    const bundle = store.getAnalytics();
    const { unfilteredKpis, unfilteredAnalytics, totalCount } = store.getDatasetInfo();
    const state = store.getState();

    if (bundle.records.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3 class="section-title">No Matching Loan Records</h3>
          <p class="section-desc">
            The current combination of global filters matches 0 of ${fmtInt(totalCount)} loans. Broaden or remove one or more chips above to continue exploring.
          </p>
          <button type="button" class="btn btn-primary" id="emptyResetBtn">Reset All Filters</button>
        </div>
      `;
      container.querySelector('#emptyResetBtn')?.addEventListener('click', () => store.resetAllFilters());
      return;
    }

    const gradeBundle = store.getAnalytics('overview_grade');
    const selectedGrade = state.crossFilter?.source === 'overview_grade' ? state.crossFilter.criteria.grade : null;
    const statusBundle = store.getAnalytics('overview_status');
    const selectedStatus = state.crossFilter?.source === 'overview_status' ? state.crossFilter.criteria.loan_status : null;
    const purposeBundle = store.getAnalytics('overview_purpose');
    const selectedPurpose = state.crossFilter?.source === 'overview_purpose' ? state.crossFilter.criteria.purpose : null;

    const tl = timeGranularity === 'year' ? bundle.timelineYear : bundle.timelineMonth;

    // Sort & slice purpose breakdown
    const purposeRowsAll = [...purposeBundle.byPurpose].sort((a, b) => (b[purposeMetric] ?? 0) - (a[purposeMetric] ?? 0));
    const purposeRows =
      purposeLimit === 'all' ? purposeRowsAll : purposeRowsAll.slice(0, Number(purposeLimit));
    const purposeTotalLoans = purposeBundle.kpis.total_loans || 1;
    const purposeTotalExp = purposeBundle.kpis.total_funded_exposure || 1;
    const purposeMaxMetric = Math.max(1, ...purposeRows.map((p) => p[purposeMetric] ?? 0));

    // Comparison calculation
    let compRows = [];
    let compLabelA = '';
    let compLabelB = '';
    let compNotice = '';
    if (compareMode === 'baseline') {
      compLabelA = store.hasAnyActiveFilters() ? `Filtered (${fmtInt(bundle.kpis.total_loans)})` : 'Full Sample';
      compLabelB = `Baseline (${fmtInt(unfilteredKpis.total_loans)})`;
      compRows = computeComparison(bundle.kpis, unfilteredKpis);
    } else if (compareMode === 'grades') {
      const recA = bundle.records.filter((r) => r.grade === compareGradeA);
      const recB = bundle.records.filter((r) => r.grade === compareGradeB);
      compLabelA = `Grade ${compareGradeA} (${fmtInt(recA.length)})`;
      compLabelB = `Grade ${compareGradeB} (${fmtInt(recB.length)})`;
      compRows = computeComparison(computePortfolioKpis(recA), computePortfolioKpis(recB));
    } else {
      compNotice =
        'Year-over-year issuance comparison is unavailable on this dataset because all 10,000 analytical sample records belong to a single origination cohort (Dec 2015). Switch to Credit Grade Comparison or Filtered vs. Baseline above.';
    }

    container.innerHTML = `
      <div class="section-view">
        <div class="section-header">
          <div>
            <h2 class="section-title">Executive Overview</h2>
            <p class="section-desc">
              Portfolio scale, credit quality, origination vs. payment-activity dynamics, and baseline benchmarks across the active filter slice.
            </p>
          </div>
          <span class="badge badge-muted">Dec 2015 Cohort · ${fmtInt(bundle.records.length)} active loans</span>
        </div>

        <section class="insight-banner" aria-label="Dynamic portfolio interpretation">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>Dynamic Portfolio Interpretation</strong>
            <span class="badge badge-blue">Updates live with filters</span>
          </div>
          <ul style="margin:4px 0 0 18px;padding:0;display:flex;flex-direction:column;gap:3px;">
            ${bundle.insights.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </section>

        <!-- Timeline Card -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Portfolio Activity Over Time (Last Payment Date)</h3>
              <p class="card-sub">
                Originations all occurred in Dec 2015 (${fmtInt(bundle.records.length)} loans · ${fmtCompactUsd(bundle.kpis.total_funded_exposure)}); this series tracks latest observed payment activity from Dec 2015 through Mar 2019${tl.missingCount > 0 ? ` (${tl.missingCount} loans have no recorded payment date)` : ''}.
              </p>
            </div>
            <div class="chart-controls">
              <div class="seg-group" aria-label="Time granularity">
                <button type="button" class="seg-btn ${timeGranularity === 'month' ? 'active' : ''}" data-tl-gran="month">Monthly</button>
                <button type="button" class="seg-btn ${timeGranularity === 'year' ? 'active' : ''}" data-tl-gran="year">Yearly</button>
              </div>
              <div class="seg-group" aria-label="Timeline metric">
                <button type="button" class="seg-btn ${timeMetric === 'total_loans' ? 'active' : ''}" data-tl-metric="total_loans">Volume</button>
                <button type="button" class="seg-btn ${timeMetric === 'funded_exposure' ? 'active' : ''}" data-tl-metric="funded_exposure">Funded $</button>
                <button type="button" class="seg-btn ${timeMetric === 'resolved_charge_off_rate' ? 'active' : ''}" data-tl-metric="resolved_charge_off_rate">Default %</button>
              </div>
              <div class="seg-group" aria-label="Timeline chart type">
                <button type="button" class="seg-btn ${timeChartType === 'line' ? 'active' : ''}" data-tl-type="line">Line</button>
                <button type="button" class="seg-btn ${timeChartType === 'bar' ? 'active' : ''}" data-tl-type="bar">Bar</button>
              </div>
              <button type="button" class="btn btn-sm" id="tlLabelsBtn">${showTimeLabels ? 'Hide Labels' : 'Labels'}</button>
              <button type="button" class="btn btn-sm" id="tlCsvBtn">CSV</button>
              <button type="button" class="btn btn-sm" id="tlTableToggle">${showTimeTable ? 'Hide Table' : 'Table'}</button>
            </div>
          </div>
          ${renderTimelineSvg(tl.series)}
          <div id="tlTableMount" class="${showTimeTable ? '' : 'hidden'}" style="margin-top:12px;"></div>
        </article>

        <!-- Row 2: Grade Composition + Loan Status Mix -->
        <div class="grid-12">
          <article class="card span-7">
            <div class="card-header">
              <div>
                <h3 class="card-title">Portfolio Composition &amp; Charge-Off Rate by Grade</h3>
                <p class="card-sub">Click a grade bar to cross-filter portfolio · Inspect subgrades for A1–G5 risk progression</p>
              </div>
              <div class="chart-controls">
                <div class="seg-group">
                  <button type="button" class="seg-btn ${gradeMode === 'rate' ? 'active' : ''}" data-gr-mode="rate">Absolute $</button>
                  <button type="button" class="seg-btn ${gradeMode === 'share' ? 'active' : ''}" data-gr-mode="share">% Share</button>
                </div>
                <div class="seg-group">
                  <button type="button" class="seg-btn ${gradeView === 'combo' ? 'active' : ''}" data-gr-view="combo">Combo</button>
                  <button type="button" class="seg-btn ${gradeView === 'bars' ? 'active' : ''}" data-gr-view="bars">Bars</button>
                </div>
                <button type="button" class="btn btn-sm" id="grLabelsBtn">${showGradeLabels ? 'Labels On' : 'Labels Off'}</button>
                <button type="button" class="btn btn-sm" id="grLegendBtn">${showGradeLegend ? 'Legend On' : 'Legend Off'}</button>
                <button type="button" class="btn btn-sm" id="grTableToggle">${showGradeTable ? 'Hide Table' : 'Table'}</button>
              </div>
            </div>

            ${
              showGradeLegend && gradeView === 'combo'
                ? `<div style="display:flex;gap:14px;font-size:11px;color:var(--text-secondary);margin-bottom:6px;">
                    <span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--blue);"></i> ${gradeMode === 'share' ? 'Loan Count Share (%)' : 'Funded Exposure ($)'}</span>
                    <span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:14px;height:3px;background:var(--negative);"></i> Resolved Charge-Off Rate (%)</span>
                   </div>`
                : ''
            }

            ${
              gradeView === 'combo'
                ? renderGradeComboSvg(gradeBundle.byGrade, gradeBundle.kpis.total_loans, selectedGrade)
                : `<div class="bar-list">
                    ${gradeBundle.byGrade
                      .map((g) => {
                        const pctShare = gradeBundle.kpis.total_loans > 0 ? (g.total_loans / gradeBundle.kpis.total_loans) * 100 : 0;
                        const maxRate = Math.max(1, ...gradeBundle.byGrade.map((x) => x.resolved_charge_off_rate));
                        const wPct = Math.max(2, (g.resolved_charge_off_rate / maxRate) * 100);
                        return `
                          <div class="bar-item ${selectedGrade === g.key ? 'selected' : ''}" data-overview-grade="${g.key}">
                            <div class="bar-row-top">
                              <span><strong>${escapeHtml(g.label)}</strong> (${fmtInt(g.total_loans)} loans · ${gradeMode === 'share' ? `${pctShare.toFixed(1)}%` : fmtCompactUsd(g.funded_exposure)})</span>
                              <span class="tabular" style="font-weight:700;color:${riskColorCss(g.resolved_charge_off_rate)};">${fmtPct(g.resolved_charge_off_rate)}</span>
                            </div>
                            <div class="bar-track"><div class="bar-fill" style="width:${wPct.toFixed(1)}%;background:${riskColorCss(g.resolved_charge_off_rate)};"></div></div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }

            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;">
              <span style="font-size:11px;color:var(--text-secondary);">Drill into Subgrades:</span>
              ${gradeBundle.byGrade
                .map(
                  (g) => `<button type="button" class="btn btn-sm" data-drill-grade="${g.key}">${g.key} (${g.key}1–${g.key}5)</button>`,
                )
                .join('')}
            </div>

            <div id="grTableMount" class="${showGradeTable ? '' : 'hidden'}" style="margin-top:12px;"></div>
          </article>

          <article class="card span-5">
            <div class="card-header">
              <div>
                <h3 class="card-title">Loan Status Distribution</h3>
                <p class="card-sub">Click any status to cross-filter portfolio across all views</p>
              </div>
              <button type="button" class="btn btn-sm" id="statusCsvBtn">CSV</button>
            </div>
            <div class="bar-list">
              ${statusBundle.byLoanStatus
                .map((s) => {
                  const share = statusBundle.kpis.total_loans > 0 ? (s.total_loans / statusBundle.kpis.total_loans) * 100 : 0;
                  const barColor =
                    s.key === 'Fully Paid'
                      ? 'var(--positive)'
                      : s.key === 'Current'
                        ? 'var(--blue)'
                        : s.key === 'Charged Off'
                          ? 'var(--negative)'
                          : 'var(--warning)';
                  return `
                    <div class="bar-item ${selectedStatus === s.key ? 'selected' : ''}" data-overview-status="${escapeHtml(s.key)}">
                      <div class="bar-row-top">
                        <span><strong>${escapeHtml(s.key)}</strong></span>
                        <span class="tabular">${fmtInt(s.total_loans)} (${share.toFixed(1)}%) · ${fmtCompactUsd(s.funded_exposure)}</span>
                      </div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(1.5, share).toFixed(1)}%;background:${barColor};"></div></div>
                    </div>
                  `;
                })
                .join('')}
            </div>
            <div class="insight-note">
              Resolved population (Fully Paid + Charged Off) accounts for <strong>${fmtInt(bundle.kpis.resolved_loans)}</strong> loans; active loans (${fmtInt(bundle.kpis.active_loans)}) carry ${fmtPct(bundle.kpis.active_delinquency_rate)} current delinquency rate.
            </div>
          </article>
        </div>

        <!-- Loan Purpose Contribution -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Loan Purpose Contribution</h3>
              <p class="card-sub">Switch ranking metric, Top 5 / 10 / All, or $ vs % share. Click any bar to cross-filter or inspect grades.</p>
            </div>
            <div class="chart-controls">
              <div class="seg-group">
                <button type="button" class="seg-btn ${purposeMetric === 'funded_exposure' ? 'active' : ''}" data-p-metric="funded_exposure">Exposure</button>
                <button type="button" class="seg-btn ${purposeMetric === 'total_loans' ? 'active' : ''}" data-p-metric="total_loans">Volume</button>
                <button type="button" class="seg-btn ${purposeMetric === 'resolved_charge_off_rate' ? 'active' : ''}" data-p-metric="resolved_charge_off_rate">Default %</button>
              </div>
              <div class="seg-group">
                <button type="button" class="seg-btn ${purposeValueType === 'abs' ? 'active' : ''}" data-p-vt="abs">Abs</button>
                <button type="button" class="seg-btn ${purposeValueType === 'pct' ? 'active' : ''}" data-p-vt="pct">% Share</button>
              </div>
              <div class="seg-group">
                <button type="button" class="seg-btn ${purposeLimit === '5' ? 'active' : ''}" data-p-lim="5">Top 5</button>
                <button type="button" class="seg-btn ${purposeLimit === '10' ? 'active' : ''}" data-p-lim="10">Top 10</button>
                <button type="button" class="seg-btn ${purposeLimit === 'all' ? 'active' : ''}" data-p-lim="all">All</button>
              </div>
              <button type="button" class="btn btn-sm" id="purposeTableToggle">${showPurposeTable ? 'Hide Table' : 'Table'}</button>
            </div>
          </div>

          <div class="bar-list">
            ${purposeRows
              .map((p) => {
                const rawVal = p[purposeMetric] ?? 0;
                const widthPct = (rawVal / purposeMaxMetric) * 100;
                let valueDisplay = '';
                if (purposeMetric === 'resolved_charge_off_rate') {
                  valueDisplay = `${fmtPct(p.resolved_charge_off_rate)} · ${fmtCompactUsd(p.estimated_loss)} loss`;
                } else if (purposeValueType === 'pct') {
                  const share =
                    purposeMetric === 'funded_exposure'
                      ? (p.funded_exposure / purposeTotalExp) * 100
                      : (p.total_loans / purposeTotalLoans) * 100;
                  valueDisplay = `${share.toFixed(1)}% (${purposeMetric === 'funded_exposure' ? fmtCompactUsd(p.funded_exposure) : fmtInt(p.total_loans)})`;
                } else {
                  valueDisplay =
                    purposeMetric === 'funded_exposure'
                      ? `${fmtCompactUsd(p.funded_exposure)} (${fmtInt(p.total_loans)} loans)`
                      : `${fmtInt(p.total_loans)} loans (${fmtCompactUsd(p.funded_exposure)})`;
                }
                const fillColor =
                  purposeMetric === 'resolved_charge_off_rate' ? riskColorCss(p.resolved_charge_off_rate) : 'var(--accent)';
                return `
                  <div class="bar-item ${selectedPurpose === p.key ? 'selected' : ''}" data-overview-purpose="${escapeHtml(p.key)}">
                    <div class="bar-row-top">
                      <span><strong>${escapeHtml(p.label)}</strong></span>
                      <span style="display:inline-flex;align-items:center;gap:8px;">
                        <span class="tabular">${escapeHtml(valueDisplay)}</span>
                        <button type="button" class="btn btn-sm" style="padding:2px 7px;font-size:11px;" data-drill-purpose="${escapeHtml(p.key)}">Grades</button>
                      </span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, widthPct).toFixed(1)}%;background:${fillColor};"></div></div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div id="purposeTableMount" class="${showPurposeTable ? '' : 'hidden'}" style="margin-top:12px;"></div>
        </article>

        <!-- Interactive US Geographic Map -->
        <div id="overviewMapMount"></div>

        <!-- Comparison Module -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Side-by-Side Portfolio Comparison</h3>
              <p class="card-sub">Evaluate absolute difference and percentage delta across slices or credit grades</p>
            </div>
            <div class="chart-controls">
              <div class="seg-group">
                <button type="button" class="seg-btn ${compareMode === 'baseline' ? 'active' : ''}" data-cmp-mode="baseline">Filtered vs. Baseline</button>
                <button type="button" class="seg-btn ${compareMode === 'grades' ? 'active' : ''}" data-cmp-mode="grades">Compare Two Grades</button>
                <button type="button" class="seg-btn ${compareMode === 'years' ? 'active' : ''}" data-cmp-mode="years">Compare Issue Years</button>
              </div>
              ${
                compareMode === 'grades'
                  ? `<select class="slicer-trigger" style="width:auto;padding:4px 8px;" id="cmpGradeASelect" aria-label="First grade">
                      ${unfilteredAnalytics.byGrade.map((g) => `<option value="${g.key}" ${compareGradeA === g.key ? 'selected' : ''}>Grade ${g.key}</option>`).join('')}
                    </select>
                    <span style="font-size:12px;color:var(--text-muted);">vs</span>
                    <select class="slicer-trigger" style="width:auto;padding:4px 8px;" id="cmpGradeBSelect" aria-label="Second grade">
                      ${unfilteredAnalytics.byGrade.map((g) => `<option value="${g.key}" ${compareGradeB === g.key ? 'selected' : ''}>Grade ${g.key}</option>`).join('')}
                    </select>`
                  : ''
              }
            </div>
          </div>

          ${
            compNotice
              ? `<div class="insight-banner"><strong>Single-Cohort Origination Disclosure:</strong> ${escapeHtml(compNotice)}</div>`
              : `<div class="table-scroll">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Metric</th>
                        <th class="num">${escapeHtml(compLabelA)}</th>
                        <th class="num">${escapeHtml(compLabelB)}</th>
                        <th class="num">Absolute Diff</th>
                        <th class="num">% Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${compRows
                        .map((row) => {
                          const fmtCell = (v) =>
                            row.format === 'int'
                              ? fmtInt(v)
                              : row.format === 'compactUsd'
                                ? fmtCompactUsd(v)
                                : row.format === 'dec1'
                                  ? v.toFixed(1)
                                  : fmtPct(v);
                          const absStr =
                            row.format === 'pct'
                              ? `${row.absDiff > 0 ? '+' : ''}${row.absDiff.toFixed(2)} pp`
                              : row.format === 'dec1'
                                ? `${row.absDiff > 0 ? '+' : ''}${row.absDiff.toFixed(1)}`
                                : row.format === 'compactUsd'
                                  ? `${row.absDiff > 0 ? '+' : ''}${fmtCompactUsd(row.absDiff)}`
                                  : `${row.absDiff > 0 ? '+' : ''}${fmtInt(row.absDiff)}`;
                          const pctStr =
                            row.pctDiff === null ? '—' : `${row.pctDiff > 0 ? '+' : ''}${row.pctDiff.toFixed(1)}%`;
                          let diffColor = 'var(--text-primary)';
                          if (row.higherIsBetter === true && Math.abs(row.absDiff) > 1e-6) {
                            diffColor = row.absDiff > 0 ? 'var(--positive)' : 'var(--negative)';
                          } else if (row.higherIsBetter === false && Math.abs(row.absDiff) > 1e-6) {
                            diffColor = row.absDiff < 0 ? 'var(--positive)' : 'var(--negative)';
                          }
                          return `
                            <tr>
                              <td><strong>${escapeHtml(row.label)}</strong></td>
                              <td class="num">${escapeHtml(fmtCell(row.a))}</td>
                              <td class="num">${escapeHtml(fmtCell(row.b))}</td>
                              <td class="num" style="color:${diffColor};font-weight:600;">${escapeHtml(absStr)}</td>
                              <td class="num" style="color:${diffColor};">${escapeHtml(pctStr)}</td>
                            </tr>`;
                        })
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </article>
      </div>
    `;

    // Wire events
    container.querySelectorAll('[data-tl-gran]').forEach((b) =>
      b.addEventListener('click', () => { timeGranularity = b.getAttribute('data-tl-gran'); render(); }),
    );
    container.querySelectorAll('[data-tl-metric]').forEach((b) =>
      b.addEventListener('click', () => { timeMetric = b.getAttribute('data-tl-metric'); render(); }),
    );
    container.querySelectorAll('[data-tl-type]').forEach((b) =>
      b.addEventListener('click', () => { timeChartType = b.getAttribute('data-tl-type'); render(); }),
    );
    container.querySelector('#tlLabelsBtn')?.addEventListener('click', () => { showTimeLabels = !showTimeLabels; render(); });
    container.querySelector('#tlTableToggle')?.addEventListener('click', () => { showTimeTable = !showTimeTable; render(); });
    container.querySelector('#tlCsvBtn')?.addEventListener('click', () => {
      const cols = [
        { key: 'period', label: 'Period' },
        { key: 'total_loans', label: 'Loans' },
        { key: 'funded_exposure', label: 'Funded Exposure' },
        { key: 'resolved_charge_off_rate', label: 'Resolved Charge-Off Rate %' },
        { key: 'estimated_loss', label: 'Estimated Loss' },
      ];
      downloadTextFile('portfolio_activity_timeline.csv', buildCsvContent(tl.series, cols, store.getFilterContextSummary()));
    });

    container.querySelectorAll('[data-gr-mode]').forEach((b) =>
      b.addEventListener('click', () => { gradeMode = b.getAttribute('data-gr-mode'); render(); }),
    );
    container.querySelectorAll('[data-gr-view]').forEach((b) =>
      b.addEventListener('click', () => { gradeView = b.getAttribute('data-gr-view'); render(); }),
    );
    container.querySelector('#grLabelsBtn')?.addEventListener('click', () => { showGradeLabels = !showGradeLabels; render(); });
    container.querySelector('#grLegendBtn')?.addEventListener('click', () => { showGradeLegend = !showGradeLegend; render(); });
    container.querySelector('#grTableToggle')?.addEventListener('click', () => { showGradeTable = !showGradeTable; render(); });

    container.querySelectorAll('[data-overview-grade]').forEach((el) => {
      el.addEventListener('click', () => {
        const g = el.getAttribute('data-overview-grade');
        store.setCrossFilter({ source: 'overview_grade', label: `Grade = ${g}`, criteria: { grade: g } });
      });
    });

    container.querySelectorAll('[data-drill-grade]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        drawer.openGrade(btn.getAttribute('data-drill-grade'));
      });
    });

    container.querySelectorAll('[data-overview-status]').forEach((el) => {
      el.addEventListener('click', () => {
        const s = el.getAttribute('data-overview-status');
        store.setCrossFilter({ source: 'overview_status', label: `Status = ${s}`, criteria: { loan_status: s } });
      });
    });

    container.querySelector('#statusCsvBtn')?.addEventListener('click', () => {
      const cols = [
        { key: 'key', label: 'Loan Status' },
        { key: 'total_loans', label: 'Loans' },
        { key: 'funded_exposure', label: 'Funded Exposure' },
        { key: 'avg_fico', label: 'Avg FICO' },
        { key: 'avg_int_rate', label: 'Avg Interest Rate %' },
      ];
      downloadTextFile('loan_status_distribution.csv', buildCsvContent(statusBundle.byLoanStatus, cols, store.getFilterContextSummary()));
    });

    container.querySelectorAll('[data-p-metric]').forEach((b) =>
      b.addEventListener('click', () => { purposeMetric = b.getAttribute('data-p-metric'); render(); }),
    );
    container.querySelectorAll('[data-p-vt]').forEach((b) =>
      b.addEventListener('click', () => { purposeValueType = b.getAttribute('data-p-vt'); render(); }),
    );
    container.querySelectorAll('[data-p-lim]').forEach((b) =>
      b.addEventListener('click', () => { purposeLimit = b.getAttribute('data-p-lim'); render(); }),
    );
    container.querySelector('#purposeTableToggle')?.addEventListener('click', () => { showPurposeTable = !showPurposeTable; render(); });

    container.querySelectorAll('[data-overview-purpose]').forEach((el) => {
      el.addEventListener('click', () => {
        const p = el.getAttribute('data-overview-purpose');
        const row = purposeBundle.byPurpose.find((r) => r.key === p);
        store.setCrossFilter({ source: 'overview_purpose', label: `Purpose = ${row?.label || p}`, criteria: { purpose: p } });
      });
    });

    container.querySelectorAll('[data-drill-purpose]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        drawer.openPurpose(btn.getAttribute('data-drill-purpose'));
      });
    });

    container.querySelectorAll('[data-cmp-mode]').forEach((b) =>
      b.addEventListener('click', () => { compareMode = b.getAttribute('data-cmp-mode'); render(); }),
    );
    container.querySelector('#cmpGradeASelect')?.addEventListener('change', (e) => {
      compareGradeA = e.target.value;
      render();
    });
    container.querySelector('#cmpGradeBSelect')?.addEventListener('change', (e) => {
      compareGradeB = e.target.value;
      render();
    });

    // Mount optional detailed backing tables
    if (showTimeTable) {
      createAnalyticalTable(container.querySelector('#tlTableMount'), {
        rows: tl.series,
        compactHeader: true,
        exportFilename: 'overview_timeline.csv',
        filterContextSummary: store.getFilterContextSummary(),
        defaultSortKey: 'period',
        defaultSortDir: 'asc',
        columns: [
          { key: 'period', label: 'Period' },
          { key: 'total_loans', label: 'Loans', numeric: true, render: (r) => fmtInt(r.total_loans) },
          { key: 'funded_exposure', label: 'Funded Exp', numeric: true, render: (r) => fmtCompactUsd(r.funded_exposure) },
          { key: 'resolved_charge_off_rate', label: 'Default Rate', numeric: true, render: (r) => fmtPct(r.resolved_charge_off_rate) },
          { key: 'estimated_loss', label: 'Est. Loss', numeric: true, render: (r) => fmtCompactUsd(r.estimated_loss) },
        ],
      });
    }

    if (showGradeTable) {
      createAnalyticalTable(container.querySelector('#grTableMount'), {
        rows: gradeBundle.byGrade,
        compactHeader: true,
        exportFilename: 'overview_grade_summary.csv',
        filterContextSummary: store.getFilterContextSummary(),
        columns: [
          { key: 'label', label: 'Grade' },
          { key: 'total_loans', label: 'Loans', numeric: true, render: (r) => fmtInt(r.total_loans) },
          { key: 'funded_exposure', label: 'Funded Exp', numeric: true, render: (r) => fmtCompactUsd(r.funded_exposure) },
          { key: 'avg_int_rate', label: 'Avg Rate', numeric: true, render: (r) => fmtPct(r.avg_int_rate) },
          { key: 'avg_fico', label: 'Avg FICO', numeric: true, render: (r) => r.avg_fico.toFixed(1) },
          { key: 'resolved_charge_off_rate', label: 'Default Rate', numeric: true, render: (r) => fmtPct(r.resolved_charge_off_rate) },
          { key: 'charged_off_exposure', label: 'Charged-Off Exp', numeric: true, render: (r) => fmtCompactUsd(r.charged_off_exposure) },
        ],
      });
    }

    if (showPurposeTable) {
      createAnalyticalTable(container.querySelector('#purposeTableMount'), {
        rows: purposeRowsAll,
        compactHeader: true,
        exportFilename: 'overview_purpose_summary.csv',
        filterContextSummary: store.getFilterContextSummary(),
        columns: [
          { key: 'label', label: 'Loan Purpose' },
          { key: 'total_loans', label: 'Loans', numeric: true, render: (r) => fmtInt(r.total_loans) },
          { key: 'funded_exposure', label: 'Funded Exp', numeric: true, render: (r) => fmtCompactUsd(r.funded_exposure) },
          { key: 'resolved_charge_off_rate', label: 'Default Rate', numeric: true, render: (r) => fmtPct(r.resolved_charge_off_rate) },
          { key: 'charged_off_exposure', label: 'Charged-Off Exp', numeric: true, render: (r) => fmtCompactUsd(r.charged_off_exposure) },
          { key: 'estimated_loss', label: 'Est. Net Loss', numeric: true, render: (r) => fmtCompactUsd(r.estimated_loss) },
        ],
      });
    }

    const mapMount = container.querySelector('#overviewMapMount');
    if (mapMount) {
      createUsMapChart(mapMount, store, {
        onInspectState: (stateCode) => drawer.openState(stateCode),
      });
    }
  }

  render();
  return () => render();
}
