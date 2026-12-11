/**
 * Section 3: Loss & Recovery (Subsections A–E)
 * Charged-Off Exposure Waterfall, Weighted Recovery Analysis by Segment,
 * Interactive Grade x Purpose Loss Concentration Heatmap, Collections Effectiveness Reconciliation,
 * and PII-Free Searchable/Sortable Loan-Level Explorer.
 */

import {
  buildCsvContent,
  fmtCompactUsd,
  fmtInt,
  fmtPct,
  fmtUsd,
  riskColorCss,
} from '../data/metricsEngine.js';
import { downloadTextFile, escapeHtml } from '../utils/dom.js';
import { createAnalyticalTable } from './AnalyticalTable.js';

export function createLossRecoverySection(container, store, drawer) {
  let showWaterfallLabels = true;
  let recoveryDim = 'grade'; // grade | purpose | term | state
  let matrixMetric = 'estimated_loss'; // estimated_loss | exposure | loans
  let matrixHighlightGrade = null;
  let tableStatusScope = 'all'; // all | Charged Off | Fully Paid | Current | delinquent

  function renderWaterfallSvg(steps, chargedOffExp) {
    if (!steps || chargedOffExp <= 0) {
      return '<p class="card-sub">No charged-off exposure in the active filter slice to reconcile.</p>';
    }

    const w = 680;
    const h = 250;
    const padL = 56;
    const padR = 20;
    const padT = 24;
    const padB = 46;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;
    const maxVal = Math.max(1, chargedOffExp * 1.12);
    const slotW = innerW / steps.length;
    const barW = Math.min(82, slotW * 0.52);

    const yFor = (val) => padT + innerH - (Math.max(0, val) / maxVal) * innerH;

    const connectors = [];
    for (let i = 0; i < steps.length - 1; i++) {
      const cur = steps[i];
      const next = steps[i + 1];
      const x1 = padL + i * slotW + (slotW + barW) / 2;
      const x2 = padL + (i + 1) * slotW + (slotW - barW) / 2;
      const yLevel = cur.id === 'exposure' ? cur.end : cur.start;
      const y = yFor(yLevel);
      connectors.push(
        `<line x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--border-strong)" stroke-dasharray="3 3" />`,
      );
      void next;
    }

    const bars = steps
      .map((s, i) => {
        const x = padL + i * slotW + (slotW - barW) / 2;
        const yTop = yFor(s.end);
        const yBottom = yFor(s.start);
        const barH = Math.max(2, yBottom - yTop);
        const color =
          s.type === 'total'
            ? 'var(--blue)'
            : s.type === 'positive'
              ? 'var(--positive)'
              : 'var(--negative)';
        const valueLabel = `${s.value < 0 ? '-' : ''}${fmtCompactUsd(Math.abs(s.value))}`;
        const shortLabels = [
          'Charged-Off Exp.',
          'Pre-CO Principal',
          'Post-CO Recoveries',
          'Est. Net Loss',
        ];
        return `
          <g>
            <rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="5" fill="${color}" opacity="0.88">
              <title>${escapeHtml(s.label)}: ${escapeHtml(valueLabel)} (${s.pctOfExposure.toFixed(1)}% of charged-off exposure)</title>
            </rect>
            ${
              showWaterfallLabels
                ? `<text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(13, yTop - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-primary)" class="tabular">
                    ${escapeHtml(valueLabel)}
                   </text>`
                : ''
            }
            <text x="${(x + barW / 2).toFixed(1)}" y="${h - 24}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-primary)">
              ${escapeHtml(shortLabels[i] || s.label)}
            </text>
            <text x="${(x + barW / 2).toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">
              ${s.pctOfExposure.toFixed(1)}% of exp
            </text>
          </g>
        `;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Charged-off principal loss reconciliation waterfall chart">
        ${[0, 0.25, 0.5, 0.75, 1]
          .map((t) => {
            const val = t * maxVal;
            const y = yFor(val);
            return `
              <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
              <text x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)" class="tabular">${escapeHtml(fmtCompactUsd(val))}</text>
            `;
          })
          .join('')}
        ${connectors.join('')}
        ${bars}
      </svg>
    `;
  }

  function render() {
    const bundle = store.getAnalytics();
    const { totalCount } = store.getDatasetInfo();

    if (bundle.records.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3 class="section-title">No Matching Loan Records</h3>
          <p class="section-desc">0 of ${fmtInt(totalCount)} loans match active global filters.</p>
          <button type="button" class="btn btn-primary" id="recEmptyResetBtn">Reset All Filters</button>
        </div>
      `;
      container.querySelector('#recEmptyResetBtn')?.addEventListener('click', () => store.resetAllFilters());
      return;
    }

    const k = bundle.kpis;
    const waterfall = bundle.waterfall;

    // B: Recovery segments (only segments with charged-off exposure > 0)
    let recRows = [];
    if (recoveryDim === 'grade') {
      recRows = bundle.byGrade.filter((g) => g.charged_off_exposure > 0);
    } else if (recoveryDim === 'purpose') {
      recRows = [...bundle.byPurpose]
        .filter((p) => p.charged_off_exposure > 0)
        .sort((a, b) => b.recovery_rate_pct - a.recovery_rate_pct);
    } else if (recoveryDim === 'term') {
      recRows = bundle.byTerm.filter((t) => t.charged_off_exposure > 0);
    } else {
      recRows = [...bundle.byState]
        .filter((s) => s.charged_off_loans >= 5 && s.charged_off_exposure > 0)
        .sort((a, b) => b.recovery_rate_pct - a.recovery_rate_pct)
        .slice(0, 12);
    }
    const maxRecRate = Math.max(1, ...recRows.map((r) => r.recovery_rate_pct));

    // C: Heatmap matrix sorting
    const matrix = bundle.lossMatrix;
    const matrixRows = [...matrix.rows].sort((a, b) => {
      if (matrixHighlightGrade) {
        const ca = matrix.cellMap.get(`${a.purpose}|${matrixHighlightGrade}`)?.[matrixMetric] || 0;
        const cb = matrix.cellMap.get(`${b.purpose}|${matrixHighlightGrade}`)?.[matrixMetric] || 0;
        return cb - ca;
      }
      return (b[matrixMetric] ?? b.estimated_loss) - (a[matrixMetric] ?? a.estimated_loss);
    });
    const maxCellMetric = Math.max(
      1,
      ...Array.from(matrix.cellMap.values()).map((c) => c[matrixMetric] ?? 0),
    );

    // D: Collections Effectiveness grade breakdown + Portfolio Total
    const gradeCoRows = bundle.byGrade.filter((g) => g.charged_off_loans > 0);

    // E: Loan Explorer filtered locally by quick status pill
    let loanRows = bundle.records;
    if (tableStatusScope === 'Charged Off') {
      loanRows = loanRows.filter((r) => r.loan_status === 'Charged Off');
    } else if (tableStatusScope === 'Fully Paid') {
      loanRows = loanRows.filter((r) => r.loan_status === 'Fully Paid');
    } else if (tableStatusScope === 'Current') {
      loanRows = loanRows.filter((r) => r.loan_status === 'Current');
    } else if (tableStatusScope === 'delinquent') {
      loanRows = loanRows.filter((r) => r.delinquent_flag === 1);
    }

    container.innerHTML = `
      <div class="section-view">
        <div class="section-header">
          <div>
            <h2 class="section-title">Loss &amp; Recovery Intelligence</h2>
            <p class="section-desc">
              Principal loss reconciliation, recovery performance across segments, loss concentration hotspots, and anonymized loan-level forensics.
            </p>
          </div>
          <span class="badge ${k.charged_off_loans > 0 ? 'badge-neg' : 'badge-muted'}">
            ${fmtInt(k.charged_off_loans)} Charged-Off · ${fmtCompactUsd(k.charged_off_exposure)} Exposure
          </span>
        </div>

        <!-- A. Waterfall & B. Recovery by Segment -->
        <div class="grid-12">
          <article class="card span-7">
            <div class="card-header">
              <div>
                <h3 class="card-title">A. Charged-Off Principal Loss Reconciliation</h3>
                <p class="card-sub">
                  Reconciles original funded principal of charged-off loans less principal collected before default and post-charge-off recoveries.
                </p>
              </div>
              <div class="chart-controls">
                <button type="button" class="btn btn-sm" id="wfLabelsBtn">${showWaterfallLabels ? 'Hide Labels' : 'Labels'}</button>
                <button type="button" class="btn btn-sm" id="wfCsvBtn">CSV</button>
              </div>
            </div>

            ${renderWaterfallSvg(waterfall, k.charged_off_exposure)}

            <div class="insight-note">
              Note: Of <strong>${fmtCompactUsd(k.charged_off_exposure)}</strong> charged-off funded exposure, borrowers repaid <strong>${fmtCompactUsd(k.co_principal_recovered)}</strong> principal prior to default and collections recovered <strong>${fmtCompactUsd(k.co_recoveries)}</strong> post-default (${fmtPct(k.recovery_rate_pct)} recovery rate), leaving <strong>${fmtCompactUsd(k.estimated_unrecovered_principal)}</strong> estimated unrecovered principal.
            </div>
          </article>

          <article class="card span-5">
            <div class="card-header">
              <div>
                <h3 class="card-title">B. Weighted Recovery Rate by Segment</h3>
                <p class="card-sub">Portfolio weighted recovery rate: <strong>${fmtPct(k.recovery_rate_pct)}</strong> (Recoveries / Charged-Off Exposure)</p>
              </div>
              <div class="chart-controls">
                <div class="seg-group">
                  <button type="button" class="seg-btn ${recoveryDim === 'grade' ? 'active' : ''}" data-rec-dim="grade">Grade</button>
                  <button type="button" class="seg-btn ${recoveryDim === 'purpose' ? 'active' : ''}" data-rec-dim="purpose">Purpose</button>
                  <button type="button" class="seg-btn ${recoveryDim === 'term' ? 'active' : ''}" data-rec-dim="term">Term</button>
                  <button type="button" class="seg-btn ${recoveryDim === 'state' ? 'active' : ''}" data-rec-dim="state">States (5+)</button>
                </div>
              </div>
            </div>

            ${
              recRows.length === 0
                ? '<p class="card-sub">No segments with charged-off loans under the current filter and threshold.</p>'
                : `<div class="bar-list">
                    ${recRows
                      .map((r) => {
                        const w = Math.max(2, (r.recovery_rate_pct / maxRecRate) * 100);
                        const barColor =
                          r.recovery_rate_pct >= k.recovery_rate_pct ? 'var(--positive)' : 'var(--warning)';
                        return `
                          <div class="bar-item" style="cursor:default;">
                            <div class="bar-row-top">
                              <span><strong>${escapeHtml(r.label)}</strong> · ${fmtCompactUsd(r.total_recoveries)} / ${fmtCompactUsd(r.charged_off_exposure)}</span>
                              <span class="tabular" style="font-weight:700;color:${barColor};">${fmtPct(r.recovery_rate_pct)}</span>
                            </div>
                            <div class="bar-track"><div class="bar-fill" style="width:${w.toFixed(1)}%;background:${barColor};"></div></div>
                          </div>`;
                      })
                      .join('')}
                  </div>`
            }
          </article>
        </div>

        <!-- C. Grade x Purpose Loss Concentration Heatmap -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">C. Loss Concentration Heatmap (Grade × Purpose)</h3>
              <p class="card-sub">
                Click any populated cell to drill into contributing charged-off loan records. Click a Grade header to sort purposes by that grade.
              </p>
            </div>
            <div class="chart-controls">
              <div class="seg-group">
                <button type="button" class="seg-btn ${matrixMetric === 'estimated_loss' ? 'active' : ''}" data-mx-metric="estimated_loss">Est. Net Loss</button>
                <button type="button" class="seg-btn ${matrixMetric === 'exposure' ? 'active' : ''}" data-mx-metric="exposure">Charged-Off $</button>
                <button type="button" class="seg-btn ${matrixMetric === 'loans' ? 'active' : ''}" data-mx-metric="loans">CO Loans</button>
              </div>
              ${
                matrixHighlightGrade
                  ? `<button type="button" class="btn btn-sm" id="clearMatrixSortBtn">Clear Sort (Grade ${escapeHtml(matrixHighlightGrade)})</button>`
                  : ''
              }
            </div>
          </div>

          ${
            matrixRows.length === 0
              ? '<p class="card-sub">No charged-off loans in the active slice to populate the heatmap.</p>'
              : `<div class="table-scroll">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Loan Purpose</th>
                        ${matrix.grades
                          .map(
                            (g) => `
                          <th class="num sortable" data-mx-grade-sort="${g}" title="Sort rows by Grade ${g}">
                            Grade ${g}${matrixHighlightGrade === g ? ' ▼' : ''}
                          </th>`,
                          )
                          .join('')}
                        <th class="num">Total Net Loss</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${matrixRows
                        .map(
                          (row) => `
                        <tr>
                          <td>
                            <button type="button" class="btn-ghost" style="border:none;padding:0;font-weight:700;cursor:pointer;text-align:left;" data-mx-purpose-drill="${escapeHtml(row.purpose)}" title="Inspect Grade mix for ${escapeHtml(row.label)}">
                              ${escapeHtml(row.label)}
                            </button>
                          </td>
                          ${matrix.grades
                            .map((g) => {
                              const cell = matrix.cellMap.get(`${row.purpose}|${g}`);
                              if (!cell) {
                                return '<td class="num" style="color:var(--text-muted);">—</td>';
                              }
                              const val = cell[matrixMetric] ?? 0;
                              const intensity = Math.min(0.85, Math.max(0.08, val / maxCellMetric));
                              const bg = `rgba(239, 68, 68, ${intensity.toFixed(2)})`;
                              const label =
                                matrixMetric === 'loans' ? fmtInt(val) : fmtCompactUsd(val);
                              return `
                                <td
                                  class="num clickable"
                                  data-mx-cell="${escapeHtml(row.purpose)}|${g}"
                                  style="background:${bg};font-weight:600;border-left:1px solid var(--border-subtle);"
                                  title="Grade ${g} × ${escapeHtml(row.label)}: ${fmtInt(cell.loans)} CO loans | Exp ${fmtCompactUsd(cell.exposure)} | Rec ${fmtCompactUsd(cell.recoveries)} | Est. Loss ${fmtCompactUsd(cell.estimated_loss)} — Click to inspect loans"
                                >
                                  ${escapeHtml(label)}
                                </td>`;
                            })
                            .join('')}
                          <td class="num"><strong>${fmtCompactUsd(row.estimated_loss)}</strong></td>
                        </tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </article>

        <!-- D. Collections Effectiveness Reconciliation Table -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">D. Collections Effectiveness &amp; Exposure Reconciliation by Grade</h3>
              <p class="card-sub">
                Cumulative post-charge-off recoveries vs. remaining net principal exposure. Rows reconcile to portfolio KPI totals.
              </p>
            </div>
            <button type="button" class="btn btn-sm" id="collCsvBtn">Export CSV</button>
          </div>

          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Credit Grade</th>
                  <th class="num">Charged-Off Loans</th>
                  <th class="num">Charged-Off Exp</th>
                  <th class="num">Pre-CO Principal</th>
                  <th class="num">Post-CO Recoveries</th>
                  <th class="num">Recovery Rate</th>
                  <th class="num">Est. Unrec. Principal</th>
                  <th class="num">Net Loss %</th>
                </tr>
              </thead>
              <tbody>
                ${
                  gradeCoRows.length === 0
                    ? '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">No charged-off loans in current filter slice.</td></tr>'
                    : gradeCoRows
                        .map(
                          (g) => `
                        <tr class="clickable" data-coll-grade="${g.key}" title="Inspect Grade ${g.key} subgrades">
                          <td><strong>${escapeHtml(g.label)}</strong></td>
                          <td class="num">${fmtInt(g.charged_off_loans)}</td>
                          <td class="num">${fmtUsd(g.charged_off_exposure)}</td>
                          <td class="num">${fmtUsd(g.co_principal_recovered)}</td>
                          <td class="num" style="color:var(--positive);">${fmtUsd(g.total_recoveries)}</td>
                          <td class="num"><strong>${fmtPct(g.recovery_rate_pct)}</strong></td>
                          <td class="num" style="color:var(--negative);">${fmtUsd(g.estimated_loss)}</td>
                          <td class="num">${fmtPct(g.estimated_net_loss_pct)}</td>
                        </tr>`,
                        )
                        .join('')
                }
                ${
                  gradeCoRows.length > 0
                    ? `<tr class="total-row">
                        <td>Portfolio Total</td>
                        <td class="num">${fmtInt(k.charged_off_loans)}</td>
                        <td class="num">${fmtUsd(k.charged_off_exposure)}</td>
                        <td class="num">${fmtUsd(k.co_principal_recovered)}</td>
                        <td class="num">${fmtUsd(k.total_recoveries)}</td>
                        <td class="num">${fmtPct(k.recovery_rate_pct)}</td>
                        <td class="num">${fmtUsd(k.estimated_unrecovered_principal)}</td>
                        <td class="num">${fmtPct(k.estimated_net_loss_pct)}</td>
                      </tr>`
                    : ''
                }
              </tbody>
            </table>
          </div>
          <div class="insight-note">
            Collection timing constraint: Source data reports cumulative post-charge-off recovery proceeds (<span class="mono">recoveries</span>) without installment-level collection timestamps; monthly collection pacing projections are intentionally omitted.
          </div>
        </article>

        <!-- E. PII-Free Loan-Level Detail Explorer -->
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">E. Detailed Loan-Level Explorer (PII-Free)</h3>
              <p class="card-sub">
                Search by Loan ID or attribute, sort by financial risk fields, and click any record for full principal/recovery forensic detail.
              </p>
            </div>
            <div class="chart-controls">
              <div class="seg-group" aria-label="Quick table status scope">
                <button type="button" class="seg-btn ${tableStatusScope === 'all' ? 'active' : ''}" data-tbl-scope="all">All (${fmtInt(bundle.records.length)})</button>
                <button type="button" class="seg-btn ${tableStatusScope === 'Charged Off' ? 'active' : ''}" data-tbl-scope="Charged Off">Charged Off</button>
                <button type="button" class="seg-btn ${tableStatusScope === 'Fully Paid' ? 'active' : ''}" data-tbl-scope="Fully Paid">Fully Paid</button>
                <button type="button" class="seg-btn ${tableStatusScope === 'Current' ? 'active' : ''}" data-tbl-scope="Current">Current</button>
                <button type="button" class="seg-btn ${tableStatusScope === 'delinquent' ? 'active' : ''}" data-tbl-scope="delinquent">Delinquent</button>
              </div>
            </div>
          </div>

          <div id="loanExplorerMount"></div>
        </article>
      </div>
    `;

    // Wire events
    container.querySelector('#wfLabelsBtn')?.addEventListener('click', () => {
      showWaterfallLabels = !showWaterfallLabels;
      render();
    });

    container.querySelector('#wfCsvBtn')?.addEventListener('click', () => {
      const cols = [
        { key: 'label', label: 'Reconciliation Step' },
        { key: 'value', label: 'Amount USD', get: (r) => r.value.toFixed(2) },
        { key: 'pctOfExposure', label: '% of Charged-Off Exposure' },
      ];
      downloadTextFile('loss_reconciliation_waterfall.csv', buildCsvContent(waterfall, cols, store.getFilterContextSummary()));
    });

    container.querySelectorAll('[data-rec-dim]').forEach((btn) =>
      btn.addEventListener('click', () => { recoveryDim = btn.getAttribute('data-rec-dim'); render(); }),
    );

    container.querySelectorAll('[data-mx-metric]').forEach((btn) =>
      btn.addEventListener('click', () => { matrixMetric = btn.getAttribute('data-mx-metric'); render(); }),
    );
    container.querySelectorAll('[data-mx-grade-sort]').forEach((th) =>
      th.addEventListener('click', () => {
        const g = th.getAttribute('data-mx-grade-sort');
        matrixHighlightGrade = matrixHighlightGrade === g ? null : g;
        render();
      }),
    );
    container.querySelector('#clearMatrixSortBtn')?.addEventListener('click', () => {
      matrixHighlightGrade = null;
      render();
    });
    container.querySelectorAll('[data-mx-purpose-drill]').forEach((btn) =>
      btn.addEventListener('click', () => drawer.openPurpose(btn.getAttribute('data-mx-purpose-drill'))),
    );
    container.querySelectorAll('[data-mx-cell]').forEach((td) =>
      td.addEventListener('click', () => {
        const [purpose, grade] = td.getAttribute('data-mx-cell').split('|');
        drawer.openLossCell(purpose, grade);
      }),
    );

    container.querySelectorAll('[data-coll-grade]').forEach((tr) =>
      tr.addEventListener('click', () => drawer.openGrade(tr.getAttribute('data-coll-grade'))),
    );

    container.querySelector('#collCsvBtn')?.addEventListener('click', () => {
      const cols = [
        { key: 'label', label: 'Credit Grade' },
        { key: 'charged_off_loans', label: 'Charged-Off Loans' },
        { key: 'charged_off_exposure', label: 'Charged-Off Exposure' },
        { key: 'co_principal_recovered', label: 'Principal Collected Before Default' },
        { key: 'total_recoveries', label: 'Post-Charge-Off Recoveries' },
        { key: 'recovery_rate_pct', label: 'Recovery Rate %' },
        { key: 'estimated_loss', label: 'Estimated Unrecovered Principal' },
        { key: 'estimated_net_loss_pct', label: 'Net Loss %' },
      ];
      downloadTextFile('collections_effectiveness_by_grade.csv', buildCsvContent(gradeCoRows, cols, store.getFilterContextSummary()));
    });

    container.querySelectorAll('[data-tbl-scope]').forEach((btn) =>
      btn.addEventListener('click', () => { tableStatusScope = btn.getAttribute('data-tbl-scope'); render(); }),
    );

    const statusBadge = (st) => {
      if (st === 'Fully Paid') return '<span class="badge badge-pos">Fully Paid</span>';
      if (st === 'Current') return '<span class="badge badge-blue">Current</span>';
      if (st === 'Charged Off') return '<span class="badge badge-neg">Charged Off</span>';
      return `<span class="badge badge-warn">${escapeHtml(st)}</span>`;
    };

    createAnalyticalTable(container.querySelector('#loanExplorerMount'), {
      rows: loanRows,
      compactHeader: true,
      pageSize: 10,
      searchPlaceholder: 'Search Loan ID, grade, purpose, state...',
      exportFilename: 'loan_level_explorer.csv',
      filterContextSummary: store.getFilterContextSummary(),
      defaultSortKey: tableStatusScope === 'Charged Off' ? 'estimated_loss' : 'funded_amnt',
      defaultSortDir: 'desc',
      onRowClick: (rec) => drawer.openLoan(rec),
      columns: [
        { key: 'id', label: 'Loan ID', render: (r) => `<span class="mono">#${r.id}</span>`, sortValue: (r) => r.id },
        { key: 'loan_status', label: 'Status', render: (r) => statusBadge(r.loan_status) },
        { key: 'sub_grade', label: 'Subgrade', render: (r) => `<strong>${escapeHtml(r.sub_grade)}</strong>` },
        { key: 'purpose_label', label: 'Purpose' },
        { key: 'addr_state', label: 'State' },
        { key: 'term_months', label: 'Term', render: (r) => `${r.term_months}m`, numeric: true, sortValue: (r) => r.term_months },
        { key: 'funded_amnt', label: 'Funded', numeric: true, render: (r) => fmtUsd(r.funded_amnt) },
        { key: 'int_rate', label: 'Rate', numeric: true, render: (r) => `${r.int_rate.toFixed(2)}%` },
        { key: 'fico_score', label: 'FICO', numeric: true, render: (r) => Math.round(r.fico_score) },
        { key: 'dti', label: 'DTI', numeric: true, render: (r) => `${r.dti.toFixed(2)}%` },
        { key: 'recoveries', label: 'Recoveries', numeric: true, render: (r) => fmtUsd(r.recoveries) },
        { key: 'estimated_loss', label: 'CO Est. Loss', numeric: true, render: (r) => fmtUsd(r.estimated_loss) },
      ],
    });
  }

  render();
  return () => render();
}
