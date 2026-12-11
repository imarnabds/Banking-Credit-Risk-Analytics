/**
 * Slide-Over Drill-Down & Drill-Through Drawer.
 * Inspects Grade -> Subgrades, State Composition, Purpose -> Grades, DTI -> FICO,
 * Grade x Purpose Loss Matrix Cells, and individual PII-free Loan Records.
 */

import { formatPurpose } from '../data/dataLoader.js';
import {
  aggregateByDimension,
  computePortfolioKpis,
  fmtCompactUsd,
  fmtInt,
  fmtPct,
  fmtUsd,
  riskColorCss,
} from '../data/metricsEngine.js';
import { escapeHtml } from '../utils/dom.js';

export function createDrilldownDrawer(container, store) {
  let payload = null;

  function close() {
    payload = null;
    container.innerHTML = '';
  }

  function statusBadgeClass(status) {
    if (status === 'Fully Paid') return 'badge-pos';
    if (status === 'Current') return 'badge-blue';
    if (status === 'Charged Off') return 'badge-neg';
    return 'badge-warn';
  }

  function renderSubTable(title, rows, keyColLabel) {
    if (rows.length === 0) {
      return '<p class="card-sub">No matching records in the current filter slice.</p>';
    }
    return `
      <div>
        <h4 class="card-title" style="margin-bottom:8px;">${escapeHtml(title)}</h4>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>${escapeHtml(keyColLabel)}</th>
                <th class="num">Loans</th>
                <th class="num">Funded Exp</th>
                <th class="num">Avg Rate</th>
                <th class="num">Default Rate</th>
                <th class="num">Est. Loss</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr>
                  <td><strong>${escapeHtml(r.label)}</strong></td>
                  <td class="num">${fmtInt(r.total_loans)}</td>
                  <td class="num">${fmtCompactUsd(r.funded_exposure)}</td>
                  <td class="num">${fmtPct(r.avg_int_rate)}</td>
                  <td class="num" style="color:${riskColorCss(r.resolved_charge_off_rate)};font-weight:700;">
                    ${fmtPct(r.resolved_charge_off_rate)}
                  </td>
                  <td class="num">${fmtCompactUsd(r.estimated_loss)}</td>
                </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderLoanSummaryChips(k) {
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;">
        <div class="card" style="padding:10px;"><div class="kpi-label">Loans</div><div class="kpi-value tabular" style="font-size:17px;">${fmtInt(k.total_loans)}</div></div>
        <div class="card" style="padding:10px;"><div class="kpi-label">Funded Exp</div><div class="kpi-value tabular" style="font-size:17px;">${fmtCompactUsd(k.total_funded_exposure)}</div></div>
        <div class="card" style="padding:10px;"><div class="kpi-label">Default Rate</div><div class="kpi-value tabular" style="font-size:17px;color:${riskColorCss(k.resolved_charge_off_rate)};">${fmtPct(k.resolved_charge_off_rate)}</div></div>
        <div class="card" style="padding:10px;"><div class="kpi-label">Recovery Rate</div><div class="kpi-value tabular" style="font-size:17px;">${fmtPct(k.recovery_rate_pct)}</div></div>
      </div>
    `;
  }

  function renderLoansList(loans, title = 'Contributing Loans (Top 25 by Exposure / Loss)') {
    if (loans.length === 0) return '<p class="card-sub">No contributing loan records match active filters.</p>';
    const shown = [...loans].sort((a, b) => (b.estimated_loss || b.funded_amnt) - (a.estimated_loss || a.funded_amnt)).slice(0, 25);
    return `
      <div>
        <h4 class="card-title" style="margin-bottom:8px;">${escapeHtml(title)}</h4>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Loan ID</th>
                <th>Status</th>
                <th>Subgrade</th>
                <th class="num">Funded</th>
                <th class="num">Rate</th>
                <th class="num">FICO</th>
                <th class="num">Est. Loss</th>
              </tr>
            </thead>
            <tbody>
              ${shown
                .map(
                  (r) => `
                <tr class="clickable" data-drill-loan="${r.id}">
                  <td class="mono">#${r.id}</td>
                  <td><span class="badge ${statusBadgeClass(r.loan_status)}">${escapeHtml(r.loan_status)}</span></td>
                  <td>${escapeHtml(r.sub_grade)}</td>
                  <td class="num">${fmtUsd(r.funded_amnt)}</td>
                  <td class="num">${r.int_rate.toFixed(2)}%</td>
                  <td class="num">${Math.round(r.fico_score)}</td>
                  <td class="num">${fmtUsd(r.estimated_loss)}</td>
                </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function render() {
    if (!payload) {
      container.innerHTML = '';
      return;
    }

    const baseRecords = store.getFilteredRecords();
    const filterSummary = store.getFilterContextSummary();
    let title = '';
    let subtitle = '';
    let bodyHtml = '';
    let applyFilterAction = null;

    if (payload.type === 'grade') {
      const subset = baseRecords.filter((r) => r.grade === payload.grade);
      const k = computePortfolioKpis(subset);
      const subgrades = aggregateByDimension(subset, 'sub_grade');
      title = `Grade ${payload.grade} — Subgrade Drill-Down`;
      subtitle = `Granular risk progression from ${payload.grade}1 through ${payload.grade}5`;
      bodyHtml = `
        ${renderLoanSummaryChips(k)}
        ${renderSubTable(`Subgrades within Grade ${payload.grade}`, subgrades, 'Subgrade')}
        ${renderLoansList(subset.filter((r) => r.loan_status === 'Charged Off'), `Top Charged-Off Loans in Grade ${payload.grade}`)}
      `;
      applyFilterAction = {
        label: `Filter Whole Dashboard to Grade ${payload.grade}`,
        apply: () => {
          store.setFilterValues('grade', [payload.grade]);
          store.setCrossFilter(null);
          close();
        },
      };
    } else if (payload.type === 'state') {
      const subset = baseRecords.filter((r) => r.addr_state === payload.state);
      const k = computePortfolioKpis(subset);
      const byGrade = aggregateByDimension(subset, 'grade', (g) => `Grade ${g}`);
      const byPurpose = aggregateByDimension(subset, 'purpose', formatPurpose).sort((a, b) => b.funded_exposure - a.funded_exposure).slice(0, 6);
      title = `State Portfolio Composition: ${payload.state}`;
      subtitle = `${fmtInt(subset.length)} loans matching active global filters`;
      bodyHtml = `
        ${renderLoanSummaryChips(k)}
        ${renderSubTable(`Credit Grade Mix in ${payload.state}`, byGrade, 'Grade')}
        ${renderSubTable(`Top Loan Purposes in ${payload.state}`, byPurpose, 'Purpose')}
      `;
      applyFilterAction = {
        label: `Filter Global Slicer to State = ${payload.state}`,
        apply: () => {
          store.setFilterValues('addrState', [payload.state]);
          store.setCrossFilter(null);
          close();
        },
      };
    } else if (payload.type === 'purpose') {
      const subset = baseRecords.filter((r) => r.purpose === payload.purpose);
      const k = computePortfolioKpis(subset);
      const byGrade = aggregateByDimension(subset, 'grade', (g) => `Grade ${g}`);
      title = `Loan Purpose Breakdown: ${formatPurpose(payload.purpose)}`;
      subtitle = `Credit grade mix & charge-off impact within selected purpose`;
      bodyHtml = `
        ${renderLoanSummaryChips(k)}
        ${renderSubTable(`Grade Distribution (${formatPurpose(payload.purpose)})`, byGrade, 'Grade')}
        ${renderLoansList(subset.filter((r) => r.loan_status === 'Charged Off'), 'Top Charged-Off Accounts')}
      `;
      applyFilterAction = {
        label: `Filter Global Slicer to ${formatPurpose(payload.purpose)}`,
        apply: () => {
          store.setFilterValues('purpose', [payload.purpose]);
          store.setCrossFilter(null);
          close();
        },
      };
    } else if (payload.type === 'dti') {
      const subset = baseRecords.filter((r) => r.dti_band === payload.dtiBand);
      const k = computePortfolioKpis(subset);
      const byFico = aggregateByDimension(subset, 'fico_band');
      title = `DTI Band ${payload.dtiBand}% — FICO Risk Matrix`;
      subtitle = `Evaluating credit score segmentation inside DTI ${payload.dtiBand}%`;
      bodyHtml = `
        ${renderLoanSummaryChips(k)}
        ${renderSubTable(`FICO Bands inside DTI ${payload.dtiBand}%`, byFico, 'FICO Band')}
      `;
      applyFilterAction = {
        label: `Filter Global Slicer to DTI ${payload.dtiBand}%`,
        apply: () => {
          store.setFilterValues('dtiBand', [payload.dtiBand]);
          store.setCrossFilter(null);
          close();
        },
      };
    } else if (payload.type === 'cell') {
      const subset = baseRecords.filter(
        (r) => r.purpose === payload.purpose && r.grade === payload.grade && r.loan_status === 'Charged Off',
      );
      const k = computePortfolioKpis(subset);
      title = `Loss Concentration: Grade ${payload.grade} × ${formatPurpose(payload.purpose)}`;
      subtitle = `${fmtInt(subset.length)} charged-off loans driving ${fmtCompactUsd(k.estimated_unrecovered_principal)} estimated net loss`;
      bodyHtml = `
        ${renderLoanSummaryChips(k)}
        ${renderLoansList(subset, 'Contributing Charged-Off Records (PII-Free)')}
      `;
    } else if (payload.type === 'loan') {
      const r = payload.loan;
      title = `Loan Record #${r.id}`;
      subtitle = `Grade ${r.grade} (${r.sub_grade}) · ${formatPurpose(r.purpose)} · ${r.addr_state} · Issue ${r.issue_date}`;
      const rows = [
        ['Loan Status', `<span class="badge ${statusBadgeClass(r.loan_status)}">${escapeHtml(r.loan_status)}</span>`],
        ['Funded Amount', fmtUsd(r.funded_amnt)],
        ['Loan Term', `${r.term_months} months`],
        ['Interest Rate', `${r.int_rate.toFixed(2)}%`],
        ['Monthly Installment', fmtUsd(r.installment)],
        ['FICO Score & Band', `${Math.round(r.fico_score)} (${escapeHtml(r.fico_band)})`],
        ['DTI & Band', `${r.dti.toFixed(2)}% (${escapeHtml(r.dti_band)})`],
        ['Annual Income', fmtUsd(r.annual_inc)],
        ['Home Ownership', escapeHtml(r.home_ownership)],
        ['Employment Tenure', escapeHtml(r.emp_length)],
        ['Verification Status', escapeHtml(r.verification_status)],
        ['Last Payment Date', escapeHtml(r.last_payment_date || 'None recorded')],
        ['Total Payments Received', fmtUsd(r.total_pymnt)],
        ['Principal Recovered', fmtUsd(r.total_rec_prncp)],
        ['Interest Recovered', fmtUsd(r.total_rec_int)],
        ['Post-Default Recoveries', fmtUsd(r.recoveries)],
        ['Estimated Unrecovered Principal', `<strong>${fmtUsd(r.estimated_loss)}</strong>`],
      ];
      bodyHtml = `
        <div class="table-scroll">
          <table class="data-table">
            <tbody>
              ${rows
                .map(([label, val]) => `<tr><td style="color:var(--text-secondary);">${escapeHtml(label)}</td><td class="num">${val}</td></tr>`)
                .join('')}
            </tbody>
          </table>
        </div>
        <p class="card-sub">Personally identifying fields (employer titles and ZIP codes) are intentionally excluded from this platform.</p>
      `;
    }

    container.innerHTML = `
      <div class="drawer-backdrop" id="drilldownBackdrop" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <aside class="drawer-panel">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              <h3 class="section-title" style="font-size:17px;">${escapeHtml(title)}</h3>
              <p class="section-desc">${escapeHtml(subtitle)}</p>
            </div>
            <button type="button" class="btn btn-sm" id="closeDrawerBtn" aria-label="Close drill-down">Close ×</button>
          </div>

          <div class="insight-banner" style="padding:8px 12px;font-size:12px;">
            <strong>Active Context Preserved:</strong> ${escapeHtml(filterSummary)}
          </div>

          ${
            applyFilterAction
              ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm btn-primary" id="applyDrawerFilterBtn">${escapeHtml(applyFilterAction.label)}</button>
                </div>`
              : ''
          }

          ${bodyHtml}
        </aside>
      </div>
    `;

    container.querySelector('#closeDrawerBtn')?.addEventListener('click', close);
    container.querySelector('#drilldownBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'drilldownBackdrop') close();
    });
    container.querySelector('#applyDrawerFilterBtn')?.addEventListener('click', () => {
      applyFilterAction?.apply();
    });
    container.querySelectorAll('[data-drill-loan]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const id = Number(tr.getAttribute('data-drill-loan'));
        const rec = store.getFilteredRecords().find((r) => r.id === id);
        if (rec) {
          payload = { type: 'loan', loan: rec };
          render();
        }
      });
    });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', (e) => {
      if (payload && e.key === 'Escape') close();
    });
  }

  return {
    openGrade: (grade) => { payload = { type: 'grade', grade }; render(); },
    openState: (state) => { payload = { type: 'state', state }; render(); },
    openPurpose: (purpose) => { payload = { type: 'purpose', purpose }; render(); },
    openDti: (dtiBand) => { payload = { type: 'dti', dtiBand }; render(); },
    openLossCell: (purpose, grade) => { payload = { type: 'cell', purpose, grade }; render(); },
    openLoan: (loan) => { payload = { type: 'loan', loan }; render(); },
    close,
  };
}
