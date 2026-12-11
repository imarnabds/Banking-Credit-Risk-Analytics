/**
 * Global Synchronized Power BI-Style Slicer Panel.
 * Features searchable multi-select dropdowns, cascading facet counts, date-range filters,
 * active filter chips, expand/collapse controls, and Reset All Filters.
 */

import { fmtInt } from '../data/metricsEngine.js';
import { FILTER_SPECS } from '../state/filterStore.js';
import { escapeHtml } from '../utils/dom.js';

export function renderFilterPanel(container, store) {
  let openDropdownKey = null;
  const searchTerms = new Map();

  function formatTriggerSummary(spec, options) {
    const selected = options.filter((o) => o.selected);
    if (selected.length === 0) return 'All';
    if (selected.length === 1) return selected[0].label;
    return `${selected.length} selected`;
  }

  function renderSlicerControl(spec, options) {
    const isOpen = openDropdownKey === spec.key;
    const query = (searchTerms.get(spec.key) || '').trim().toLowerCase();
    const visibleOptions = query
      ? options.filter(
          (o) =>
            o.label.toLowerCase().includes(query) ||
            o.value.toLowerCase().includes(query),
        )
      : options;
    const selectedCount = options.filter((o) => o.selected).length;
    const showSearch = spec.searchable || options.length >= 6;
    const singleOptionBadge =
      spec.key === 'issueYear' && options.length === 1
        ? '<span class="badge badge-muted">Single cohort</span>'
        : '';

    return `
      <div class="slicer-box" data-slicer="${spec.key}">
        <div class="slicer-label">
          <span>${escapeHtml(spec.label)}</span>
          ${
            selectedCount > 0
              ? `<button type="button" class="btn-ghost" style="padding:0 4px;font-size:11px;border:none;cursor:pointer;color:var(--accent);" data-clear-key="${spec.key}">Clear (${selectedCount})</button>`
              : singleOptionBadge
          }
        </div>
        <button
          type="button"
          class="slicer-trigger ${selectedCount > 0 ? 'active' : ''}"
          data-trigger="${spec.key}"
          aria-expanded="${isOpen}"
          aria-haspopup="listbox"
        >
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(formatTriggerSummary(spec, options))}</span>
          <span aria-hidden="true">${isOpen ? '▴' : '▾'}</span>
        </button>

        ${
          isOpen
            ? `
          <div class="slicer-dropdown" role="listbox" aria-label="${escapeHtml(spec.label)} options">
            ${
              showSearch
                ? `<input
                    type="search"
                    class="slicer-search"
                    placeholder="Search ${escapeHtml(spec.label.toLowerCase())}..."
                    value="${escapeHtml(searchTerms.get(spec.key) || '')}"
                    data-search-key="${spec.key}"
                    aria-label="Search ${escapeHtml(spec.label)}"
                  />`
                : ''
            }
            <div style="display:flex;justify-content:space-between;align-items:center;padding:2px 4px;font-size:11px;color:var(--text-muted);">
              <span>${visibleOptions.length} option${visibleOptions.length === 1 ? '' : 's'}</span>
              <span style="display:flex;gap:8px;">
                <button type="button" class="btn-ghost" style="padding:1px 4px;font-size:11px;border:none;cursor:pointer;color:var(--accent);" data-select-visible="${spec.key}">Select All</button>
                <button type="button" class="btn-ghost" style="padding:1px 4px;font-size:11px;border:none;cursor:pointer;" data-clear-key="${spec.key}">Clear</button>
              </span>
            </div>
            <div class="slicer-options">
              ${
                visibleOptions.length === 0
                  ? '<div style="padding:8px;font-size:12px;color:var(--text-muted);">No matching values in remaining slice.</div>'
                  : visibleOptions
                      .map(
                        (opt) => `
                      <div class="slicer-opt">
                        <label>
                          <input
                            type="checkbox"
                            data-opt-key="${spec.key}"
                            value="${escapeHtml(opt.value)}"
                            ${opt.selected ? 'checked' : ''}
                          />
                          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(opt.label)}</span>
                        </label>
                        <span class="tabular" style="font-size:11px;color:${opt.count === 0 ? 'var(--negative)' : 'var(--text-muted)'};">
                          ${fmtInt(opt.count)}
                        </span>
                      </div>`,
                      )
                      .join('')
              }
            </div>
          </div>`
            : ''
        }
      </div>
    `;
  }

  function render() {
    const state = store.getState();
    const { meta, totalCount } = store.getDatasetInfo();
    const filteredCount = store.getFilteredRecords().length;
    const facetOptions = store.getFacetOptions();
    const chips = store.getActiveChips();
    const activeCount = store.countActiveFilters();

    const quickSpecs = FILTER_SPECS.filter((s) => s.quick);
    const advancedSpecs = FILTER_SPECS.filter((s) => !s.quick);
    const cohortMin = meta?.cohortInfo?.issueDateMin || '2015-12-01';
    const cohortMax = meta?.cohortInfo?.issueDateMax || '2015-12-01';
    const lpMinBound = meta?.cohortInfo?.lastPaymentDateMin || '2015-12-01';
    const lpMaxBound = meta?.cohortInfo?.lastPaymentDateMax || '2019-03-01';

    container.innerHTML = `
      <section class="filter-panel" aria-label="Global Portfolio Slicers">
        <div class="filter-summary-bar">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
            <strong style="font-size:13px;">Global Slicers</strong>
            <span class="pill-status ${filteredCount < totalCount ? 'filtered' : ''}">
              Showing <strong class="tabular">${fmtInt(filteredCount)}</strong> of <strong class="tabular">${fmtInt(totalCount)}</strong> loans
            </span>
            <span class="card-sub" style="margin:0;">
              ${activeCount > 0 ? `${activeCount} filter dimension${activeCount > 1 ? 's' : ''} active · Cascading options enabled` : 'All 13 portfolio dimensions available · Synchronized across tabs'}
            </span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <button type="button" class="btn btn-sm" id="toggleExpandFilters" aria-expanded="${state.filtersExpanded}">
              ${state.filtersExpanded ? '▴ Collapse Filters (13)' : '▾ Expand All Filters (+8 Slicers & Dates)'}
            </button>
            <button
              type="button"
              class="btn btn-sm ${activeCount > 0 ? 'btn-primary' : ''}"
              id="resetAllFiltersBtn"
              ${activeCount === 0 ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}
            >
              Reset All Filters
            </button>
          </div>
        </div>

        <div class="filter-quick-grid">
          ${quickSpecs.map((spec) => renderSlicerControl(spec, facetOptions[spec.key] || [])).join('')}
        </div>

        ${
          state.filtersExpanded
            ? `
          <div class="filter-advanced-grid">
            ${advancedSpecs.map((spec) => renderSlicerControl(spec, facetOptions[spec.key] || [])).join('')}

            <div class="slicer-box">
              <div class="slicer-label">
                <span>Issue Date Range</span>
                <span class="badge badge-muted" title="All 10,000 sample records were originated in Dec 2015">Dec 2015 cohort</span>
              </div>
              <div class="date-pair">
                <input
                  type="date"
                  class="date-input"
                  id="issueDateMinInput"
                  min="${cohortMin}"
                  max="${cohortMax}"
                  value="${escapeHtml(state.filters.issueDateMin)}"
                  aria-label="Issue date start"
                />
                <input
                  type="date"
                  class="date-input"
                  id="issueDateMaxInput"
                  min="${cohortMin}"
                  max="${cohortMax}"
                  value="${escapeHtml(state.filters.issueDateMax)}"
                  aria-label="Issue date end"
                />
              </div>
            </div>

            <div class="slicer-box">
              <div class="slicer-label">
                <span>Last Payment Date Range</span>
                ${
                  state.filters.lastPaymentMin || state.filters.lastPaymentMax
                    ? '<button type="button" class="btn-ghost" style="padding:0 4px;font-size:11px;border:none;cursor:pointer;color:var(--accent);" data-clear-key="lastPaymentDate">Clear</button>'
                    : '<span class="card-sub" style="margin:0;">2015–2019</span>'
                }
              </div>
              <div class="date-pair">
                <input
                  type="date"
                  class="date-input"
                  id="lastPaymentMinInput"
                  min="${lpMinBound}"
                  max="${lpMaxBound}"
                  value="${escapeHtml(state.filters.lastPaymentMin)}"
                  aria-label="Last payment date start"
                />
                <input
                  type="date"
                  class="date-input"
                  id="lastPaymentMaxInput"
                  min="${lpMinBound}"
                  max="${lpMaxBound}"
                  value="${escapeHtml(state.filters.lastPaymentMax)}"
                  aria-label="Last payment date end"
                />
              </div>
            </div>
          </div>`
            : ''
        }

        ${
          chips.length > 0
            ? `
          <div class="chips-row" aria-label="Active filters">
            <span style="font-size:11px;font-weight:600;color:var(--text-secondary);">Active:</span>
            ${chips
              .map(
                (chip, idx) => `
              <span class="chip">
                <span>${escapeHtml(chip.label)}</span>
                <button type="button" data-remove-chip="${idx}" aria-label="Remove filter ${escapeHtml(chip.label)}">×</button>
              </span>`,
              )
              .join('')}
          </div>`
            : ''
        }
      </section>
    `;

    // Wire actions
    container.querySelector('#toggleExpandFilters')?.addEventListener('click', () => {
      openDropdownKey = null;
      store.setFiltersExpanded(!state.filtersExpanded);
    });

    container.querySelector('#resetAllFiltersBtn')?.addEventListener('click', () => {
      openDropdownKey = null;
      store.resetAllFilters();
    });

    container.querySelectorAll('[data-trigger]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-trigger');
        openDropdownKey = openDropdownKey === key ? null : key;
        render();
        if (openDropdownKey) {
          const searchInput = container.querySelector(`[data-search-key="${openDropdownKey}"]`);
          searchInput?.focus();
        }
      });
    });

    container.querySelectorAll('[data-search-key]').forEach((input) => {
      input.addEventListener('input', (e) => {
        const key = input.getAttribute('data-search-key');
        const caret = input.selectionStart;
        searchTerms.set(key, input.value);
        render();
        const nextInput = container.querySelector(`[data-search-key="${key}"]`);
        if (nextInput) {
          nextInput.focus();
          if (typeof caret === 'number') {
            nextInput.setSelectionRange(caret, caret);
          }
        }
      });
      input.addEventListener('click', (e) => e.stopPropagation());
    });

    container.querySelectorAll('.slicer-dropdown').forEach((dd) => {
      dd.addEventListener('click', (e) => e.stopPropagation());
    });

    container.querySelectorAll('[data-opt-key]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        e.stopPropagation();
        const key = cb.getAttribute('data-opt-key');
        store.toggleFilterValue(key, cb.value);
      });
      cb.addEventListener('click', (e) => e.stopPropagation());
    });

    container.querySelectorAll('[data-select-visible]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-select-visible');
        const opts = facetOptions[key] || [];
        const query = (searchTerms.get(key) || '').trim().toLowerCase();
        const toAdd = opts
          .filter((o) => !query || o.label.toLowerCase().includes(query) || o.value.toLowerCase().includes(query))
          .map((o) => o.value);
        const existing = store.getState().filters[key] || [];
        store.setFilterValues(key, [...existing, ...toAdd]);
      });
    });

    container.querySelectorAll('[data-clear-key]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        store.clearFilterKey(btn.getAttribute('data-clear-key'));
      });
    });

    container.querySelectorAll('[data-remove-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-remove-chip'));
        chips[idx]?.remove();
      });
    });

    container.querySelector('#issueDateMinInput')?.addEventListener('change', (e) => {
      store.updateFilters({ issueDateMin: e.target.value || '' });
    });
    container.querySelector('#issueDateMaxInput')?.addEventListener('change', (e) => {
      store.updateFilters({ issueDateMax: e.target.value || '' });
    });
    container.querySelector('#lastPaymentMinInput')?.addEventListener('change', (e) => {
      store.updateFilters({ lastPaymentMin: e.target.value || '' });
    });
    container.querySelector('#lastPaymentMaxInput')?.addEventListener('change', (e) => {
      store.updateFilters({ lastPaymentMax: e.target.value || '' });
    });
  }

  document.addEventListener('click', (e) => {
    if (openDropdownKey && e.target?.isConnected && !container.contains(e.target)) {
      openDropdownKey = null;
      render();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (openDropdownKey && e.key === 'Escape') {
      openDropdownKey = null;
      render();
    }
  });

  render();
  return (reason) => {
    if (reason === 'tab') openDropdownKey = null;
    render();
  };
}
