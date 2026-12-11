/**
 * Interactive US States Choropleth Map using pre-projected AlbersUSA SVG paths.
 * Supports metric switching, SQL N>=50 reliability threshold toggle, hover tooltips,
 * click-to-cross-filter, and drill-through inspection.
 */

import { US_STATES_GEO, US_STATES_VIEWBOX } from '../data/usStatesGeo.js';
import { fmtCompactUsd, fmtInt, fmtPct, riskColorCss } from '../data/metricsEngine.js';
import { escapeHtml } from '../utils/dom.js';

const METRICS = [
  { key: 'resolved_charge_off_rate', label: 'Charge-Off Rate' },
  { key: 'funded_exposure', label: 'Funded Exposure' },
  { key: 'total_loans', label: 'Loan Volume' },
  { key: 'recovery_rate_pct', label: 'Recovery Rate' },
];

export function createUsMapChart(container, store, { onInspectState } = {}) {
  let metric = 'resolved_charge_off_rate';
  let enforceMin50 = true;

  let tooltipEl = typeof document !== 'undefined' ? document.getElementById('crpMapTooltip') : null;
  if (typeof document !== 'undefined' && !tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'crpMapTooltip';
    tooltipEl.className = 'floating-tooltip hidden';
    document.body.appendChild(tooltipEl);
  }

  function hideTooltip() {
    tooltipEl?.classList.add('hidden');
  }

  function stateFill(stats, maxExposure, maxLoans) {
    if (!stats || stats.total_loans === 0) return 'var(--map-empty)';
    if (metric === 'resolved_charge_off_rate') {
      if (enforceMin50 && stats.total_loans < 50) return 'var(--bg-elevated)';
      return riskColorCss(stats.resolved_charge_off_rate);
    }
    if (metric === 'recovery_rate_pct') {
      if (stats.charged_off_exposure === 0) return 'var(--bg-elevated)';
      if (stats.recovery_rate_pct >= 12) return 'var(--positive)';
      if (stats.recovery_rate_pct >= 8) return 'var(--accent)';
      if (stats.recovery_rate_pct >= 4) return 'var(--warning)';
      return 'var(--negative)';
    }
    if (metric === 'funded_exposure') {
      const ratio = maxExposure > 0 ? stats.funded_exposure / maxExposure : 0;
      const alpha = (0.2 + ratio * 0.78).toFixed(2);
      return `rgba(20, 184, 166, ${alpha})`;
    }
    const ratio = maxLoans > 0 ? stats.total_loans / maxLoans : 0;
    const alpha = (0.2 + ratio * 0.78).toFixed(2);
    return `rgba(56, 189, 248, ${alpha})`;
  }

  function render() {
    hideTooltip();
    const state = store.getState();
    const bundle = store.getAnalytics('us_map');
    const byStateMap = new Map(bundle.byState.map((s) => [s.key, s]));
    const activeStateCross = state.crossFilter?.source === 'us_map' ? state.crossFilter.criteria.addr_state : null;

    let maxExposure = 0;
    let maxLoans = 0;
    for (const row of bundle.byState) {
      if (row.funded_exposure > maxExposure) maxExposure = row.funded_exposure;
      if (row.total_loans > maxLoans) maxLoans = row.total_loans;
    }

    const sortedStates = [...bundle.byState]
      .filter((s) => (metric === 'resolved_charge_off_rate' && enforceMin50 ? s.total_loans >= 50 : true))
      .sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0))
      .slice(0, 8);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">US Portfolio Geography &amp; Regional Credit Risk</h3>
            <p class="card-sub">
              Click any state to cross-filter portfolio · ${enforceMin50 ? 'Highlighting states with >=50 loans (SQL reliability threshold)' : 'Showing all states regardless of sample size'}
            </p>
          </div>
          <div class="chart-controls">
            <div class="seg-group" role="group" aria-label="Map metric">
              ${METRICS.map(
                (m) => `
                <button type="button" class="seg-btn ${metric === m.key ? 'active' : ''}" data-map-metric="${m.key}">
                  ${escapeHtml(m.label)}
                </button>`,
              ).join('')}
            </div>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;color:var(--text-secondary);">
              <input type="checkbox" id="mapMin50Toggle" ${enforceMin50 ? 'checked' : ''} style="accent-color:var(--accent);" />
              <span>N &ge; 50 filter</span>
            </label>
            ${
              activeStateCross
                ? `<button type="button" class="btn btn-sm btn-primary" id="inspectSelectedStateBtn">Inspect ${escapeHtml(activeStateCross)} Details</button>
                   <button type="button" class="btn btn-sm" id="clearMapCrossBtn">Clear State</button>`
                : ''
            }
          </div>
        </div>

        <div class="grid-12" style="align-items:start;">
          <div class="span-8">
            <div class="map-wrap">
              <svg class="map-svg" viewBox="${US_STATES_VIEWBOX}" role="img" aria-label="Interactive US State Credit Risk Map">
                ${US_STATES_GEO.map((geo) => {
                  const stats = byStateMap.get(geo.id);
                  const fill = stateFill(stats, maxExposure, maxLoans);
                  const isSelected = activeStateCross === geo.id;
                  const lowConfidence = enforceMin50 && metric === 'resolved_charge_off_rate' && stats && stats.total_loans < 50;
                  return `<path
                    class="state-path ${isSelected ? 'selected' : ''}"
                    data-state-code="${geo.id}"
                    data-state-name="${escapeHtml(geo.name)}"
                    d="${geo.d}"
                    fill="${fill}"
                    opacity="${lowConfidence ? '0.45' : '1'}"
                  />`;
                }).join('')}
              </svg>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:8px;font-size:11px;color:var(--text-secondary);">
              ${
                metric === 'resolved_charge_off_rate'
                  ? `<span>Risk Legend:</span>
                     <span style="display:inline-flex;align-items:center;gap:4px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--positive);"></i> &lt;10%</span>
                     <span style="display:inline-flex;align-items:center;gap:4px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--blue);"></i> 10–15%</span>
                     <span style="display:inline-flex;align-items:center;gap:4px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--warning);"></i> 15–20%</span>
                     <span style="display:inline-flex;align-items:center;gap:4px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--negative);"></i> 20–30%</span>
                     <span style="display:inline-flex;align-items:center;gap:4px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--severe);"></i> &ge;30%</span>
                     <span style="display:inline-flex;align-items:center;gap:4px;"><i style="width:10px;height:10px;border-radius:2px;background:var(--map-empty);"></i> 0 loans (IA, ID)</span>`
                  : `<span>${escapeHtml(METRICS.find((m) => m.key === metric)?.label || '')}: Darker / brighter shade indicates higher value. Hover any state for exact totals.</span>`
              }
            </div>
          </div>

          <div class="span-4">
            <div style="font-size:12px;font-weight:700;margin-bottom:8px;color:var(--text-secondary);">
              Top States by ${escapeHtml(METRICS.find((m) => m.key === metric)?.label || '')}
            </div>
            ${
              sortedStates.length === 0
                ? '<p class="card-sub">No states match current criteria or N >= 50 threshold. Uncheck "N >= 50 filter" to inspect smaller samples.</p>'
                : `<div class="bar-list">
                    ${sortedStates
                      .map((st) => {
                        const valText =
                          metric === 'funded_exposure'
                            ? fmtCompactUsd(st.funded_exposure)
                            : metric === 'total_loans'
                              ? `${fmtInt(st.total_loans)} loans`
                              : fmtPct(st[metric] ?? 0);
                        return `
                          <div class="bar-item ${activeStateCross === st.key ? 'selected' : ''}" data-state-rank="${st.key}">
                            <div class="bar-row-top">
                              <span><strong>${escapeHtml(st.key)}</strong> · ${fmtInt(st.total_loans)} loans</span>
                              <span class="tabular" style="font-weight:700;">${escapeHtml(valText)}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);">
                              <span>Default: ${fmtPct(st.resolved_charge_off_rate)}</span>
                              <span>Exp: ${fmtCompactUsd(st.funded_exposure)}</span>
                            </div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-map-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        metric = btn.getAttribute('data-map-metric');
        render();
      });
    });

    container.querySelector('#mapMin50Toggle')?.addEventListener('change', (e) => {
      enforceMin50 = e.target.checked;
      render();
    });

    container.querySelector('#clearMapCrossBtn')?.addEventListener('click', () => {
      store.setCrossFilter(null);
    });

    container.querySelector('#inspectSelectedStateBtn')?.addEventListener('click', () => {
      if (activeStateCross && onInspectState) onInspectState(activeStateCross);
    });

    container.querySelectorAll('.state-path').forEach((pathEl) => {
      const code = pathEl.getAttribute('data-state-code');
      const name = pathEl.getAttribute('data-state-name');
      const stats = byStateMap.get(code);

      pathEl.addEventListener('mouseenter', (e) => {
        if (!tooltipEl) return;
        const body = stats
          ? `
            <div style="font-weight:700;margin-bottom:4px;">${escapeHtml(name)} (${escapeHtml(code)})</div>
            <div style="display:grid;grid-template-columns:auto auto;gap:2px 14px;" class="tabular">
              <span style="color:var(--text-secondary);">Total Loans:</span><strong>${fmtInt(stats.total_loans)}</strong>
              <span style="color:var(--text-secondary);">Funded Exposure:</span><strong>${fmtCompactUsd(stats.funded_exposure)}</strong>
              <span style="color:var(--text-secondary);">Resolved Default Rate:</span><strong style="color:${riskColorCss(stats.resolved_charge_off_rate)};">${fmtPct(stats.resolved_charge_off_rate)}</strong>
              <span style="color:var(--text-secondary);">Charged-Off Exposure:</span><strong>${fmtCompactUsd(stats.charged_off_exposure)}</strong>
              <span style="color:var(--text-secondary);">Recoveries:</span><strong>${fmtCompactUsd(stats.total_recoveries)} (${fmtPct(stats.recovery_rate_pct)})</strong>
            </div>
            ${stats.total_loans < 50 ? '<div style="margin-top:5px;font-size:11px;color:var(--warning);">Small sample (N &lt; 50 loans)</div>' : ''}
            <div style="margin-top:5px;font-size:11px;color:var(--accent);">Click state to cross-filter</div>
          `
          : `<div style="font-weight:700;">${escapeHtml(name)} (${escapeHtml(code)})</div><div style="color:var(--text-muted);">0 loans in current portfolio slice</div>`;

        tooltipEl.innerHTML = body;
        tooltipEl.classList.remove('hidden');
        positionTooltip(e);
      });

      pathEl.addEventListener('mousemove', positionTooltip);
      pathEl.addEventListener('mouseleave', hideTooltip);

      pathEl.addEventListener('click', () => {
        if (!stats || stats.total_loans === 0) return;
        store.setCrossFilter({
          source: 'us_map',
          label: `State = ${code}`,
          criteria: { addr_state: code },
        });
      });
    });

    container.querySelectorAll('[data-state-rank]').forEach((rowEl) => {
      const code = rowEl.getAttribute('data-state-rank');
      rowEl.addEventListener('click', () => {
        store.setCrossFilter({
          source: 'us_map',
          label: `State = ${code}`,
          criteria: { addr_state: code },
        });
      });
    });
  }

  function positionTooltip(e) {
    if (!tooltipEl || tooltipEl.classList.contains('hidden')) return;
    const pad = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    const rect = tooltipEl.getBoundingClientRect();
    if (x + rect.width > vw - 10) x = e.clientX - rect.width - pad;
    if (y + rect.height > vh - 10) y = e.clientY - rect.height - pad;
    tooltipEl.style.left = `${Math.max(8, x)}px`;
    tooltipEl.style.top = `${Math.max(8, y)}px`;
  }

  render();
  return () => render();
}
