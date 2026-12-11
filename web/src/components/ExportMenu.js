/**
 * Export Menu component: filtered CSVs, summary reports, Print/PDF, and shareable filtered URL.
 */

import { buildCsvContent, fmtCompactUsd, fmtInt, fmtPct, fmtUsd } from '../data/metricsEngine.js';
import { escapeHtml, downloadTextFile } from '../utils/dom.js';

const PII_SAFE_LOAN_COLUMNS = [
  { key: 'id', label: 'loan_id' },
  { key: 'issue_date', label: 'issue_date' },
  { key: 'last_payment_date', label: 'last_payment_date' },
  { key: 'loan_status', label: 'loan_status' },
  { key: 'grade', label: 'grade' },
  { key: 'sub_grade', label: 'sub_grade' },
  { key: 'term_months', label: 'term_months' },
  { key: 'loan_amnt', label: 'loan_amnt' },
  { key: 'funded_amnt', label: 'funded_amnt' },
  { key: 'int_rate', label: 'int_rate' },
  { key: 'fico_score', label: 'fico_score' },
  { key: 'fico_band', label: 'fico_band' },
  { key: 'dti', label: 'dti' },
  { key: 'dti_band', label: 'dti_band' },
  { key: 'annual_inc', label: 'annual_inc' },
  { key: 'purpose', label: 'purpose' },
  { key: 'home_ownership', label: 'home_ownership' },
  { key: 'emp_length', label: 'emp_length' },
  { key: 'verification_status', label: 'verification_status' },
  { key: 'addr_state', label: 'addr_state' },
  { key: 'total_pymnt', label: 'total_pymnt' },
  { key: 'total_rec_prncp', label: 'total_rec_prncp' },
  { key: 'total_rec_int', label: 'total_rec_int' },
  { key: 'recoveries', label: 'recoveries' },
  { key: 'estimated_loss', label: 'estimated_loss', get: (r) => r.estimated_loss.toFixed(2) },
];

export function renderExportMenu(container, store) {
  let open = false;
  let toastText = '';

  function render() {
    const analytics = store.getAnalytics();
    const n = analytics.records.length;

    container.innerHTML = `
      <div class="menu-wrap">
        <button
          type="button"
          class="btn btn-sm"
          id="exportMenuTrigger"
          aria-expanded="${open}"
          aria-haspopup="menu"
          title="Export filtered portfolio data or executive summary"
        >
          <span>Export</span>
          <span aria-hidden="true">▾</span>
        </button>
        ${
          open
            ? `
          <div class="menu-popover" role="menu" aria-label="Export options">
            <button type="button" class="menu-item" role="menuitem" data-export="loans">
              <strong>Filtered Portfolio CSV</strong>
              <span class="card-sub">${fmtInt(n)} PII-free loan records</span>
            </button>
            <button type="button" class="menu-item" role="menuitem" data-export="summary">
              <strong>Executive Summary CSV</strong>
              <span class="card-sub">KPIs &amp; segment breakdown under active filters</span>
            </button>
            <button type="button" class="menu-item" role="menuitem" data-export="print">
              <strong>Executive Report (Print / PDF)</strong>
              <span class="card-sub">Clean formatted report via browser print dialog</span>
            </button>
            <button type="button" class="menu-item" role="menuitem" data-export="url">
              <strong>Copy Shareable Filtered URL</strong>
              <span class="card-sub">Preserves tab &amp; active slicers</span>
            </button>
          </div>`
            : ''
        }
        ${toastText ? `<span class="badge badge-pos" style="margin-left:6px;">${escapeHtml(toastText)}</span>` : ''}
      </div>
    `;

    const trigger = container.querySelector('#exportMenuTrigger');
    trigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      open = !open;
      render();
    });

    container.querySelectorAll('[data-export]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mode = btn.getAttribute('data-export');
        open = false;
        const ctx = store.getFilterContextSummary();
        const bundle = store.getAnalytics();

        if (mode === 'loans') {
          const csv = buildCsvContent(bundle.records, PII_SAFE_LOAN_COLUMNS, ctx);
          downloadTextFile('credit_risk_filtered_portfolio.csv', csv);
          showToast(`Exported ${fmtInt(bundle.records.length)} loans`);
        } else if (mode === 'summary') {
          const k = bundle.kpis;
          const summaryRows = [
            { section: 'Portfolio KPI', segment: 'Total Loans', loans: k.total_loans, funded: fmtUsd(k.total_funded_exposure), rate: fmtPct(k.avg_int_rate), fico: k.avg_fico_score.toFixed(1), defaultRate: fmtPct(k.resolved_charge_off_rate), coExp: fmtUsd(k.charged_off_exposure), rec: fmtUsd(k.total_recoveries), recRate: fmtPct(k.recovery_rate_pct), estLoss: fmtUsd(k.estimated_unrecovered_principal) },
            ...bundle.byGrade.map((g) => ({
              section: 'Credit Grade',
              segment: g.label,
              loans: g.total_loans,
              funded: fmtUsd(g.funded_exposure),
              rate: fmtPct(g.avg_int_rate),
              fico: g.avg_fico.toFixed(1),
              defaultRate: fmtPct(g.resolved_charge_off_rate),
              coExp: fmtUsd(g.charged_off_exposure),
              rec: fmtUsd(g.total_recoveries),
              recRate: fmtPct(g.recovery_rate_pct),
              estLoss: fmtUsd(g.estimated_loss),
            })),
            ...bundle.byPurpose.map((p) => ({
              section: 'Loan Purpose',
              segment: p.label,
              loans: p.total_loans,
              funded: fmtUsd(p.funded_exposure),
              rate: fmtPct(p.avg_int_rate),
              fico: p.avg_fico.toFixed(1),
              defaultRate: fmtPct(p.resolved_charge_off_rate),
              coExp: fmtUsd(p.charged_off_exposure),
              rec: fmtUsd(p.total_recoveries),
              recRate: fmtPct(p.recovery_rate_pct),
              estLoss: fmtUsd(p.estimated_loss),
            })),
          ];
          const cols = [
            { key: 'section', label: 'Section' },
            { key: 'segment', label: 'Segment' },
            { key: 'loans', label: 'Total Loans' },
            { key: 'funded', label: 'Funded Exposure' },
            { key: 'rate', label: 'Avg Interest Rate' },
            { key: 'fico', label: 'Avg FICO' },
            { key: 'defaultRate', label: 'Resolved Charge-Off Rate' },
            { key: 'coExp', label: 'Charged-Off Exposure' },
            { key: 'rec', label: 'Total Recoveries' },
            { key: 'recRate', label: 'Recovery Rate' },
            { key: 'estLoss', label: 'Estimated Unrecovered Principal' },
          ];
          const csv = buildCsvContent(summaryRows, cols, ctx);
          downloadTextFile('credit_risk_executive_summary.csv', csv);
          showToast('Exported Summary CSV');
        } else if (mode === 'print') {
          render();
          window.print();
        } else if (mode === 'url') {
          const shareUrl = store.getShareableUrl();
          try {
            await navigator.clipboard.writeText(shareUrl);
            showToast('Link copied');
          } catch {
            showToast(`Copied: ${fmtCompactUsd(bundle.kpis.total_funded_exposure)} view`);
          }
        }
      });
    });
  }

  function showToast(msg) {
    toastText = msg;
    render();
    setTimeout(() => {
      toastText = '';
      render();
    }, 2400);
  }

  document.addEventListener('click', (e) => {
    if (open && e.target?.isConnected && !container.contains(e.target)) {
      open = false;
      render();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (open && e.key === 'Escape') {
      open = false;
      render();
    }
  });

  render();
  return () => render();
}
