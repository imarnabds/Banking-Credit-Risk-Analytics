/**
 * Top Navigation Bar: brand identity, section tabs, live filter indicator, theme toggle, fullscreen & export menu.
 */

import { fmtInt } from '../data/metricsEngine.js';
import { escapeHtml, getActiveTheme, setThemePreference } from '../utils/dom.js';
import { renderExportMenu } from './ExportMenu.js';

const TABS = [
  { id: 'overview', label: 'Executive Overview' },
  { id: 'drivers', label: 'Risk Drivers' },
  { id: 'recovery', label: 'Loss & Recovery' },
];

export function renderHeaderBar(container, store, { onThemeChange } = {}) {
  let exportRefresh = null;

  function render() {
    const state = store.getState();
    const { meta, totalCount } = store.getDatasetInfo();
    const filteredCount = store.getFilteredRecords().length;
    const activeCount = store.countActiveFilters();
    const isFiltered = activeCount > 0;
    const theme = getActiveTheme();
    const isFullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenElement);

    const cohortText = meta?.cohortInfo
      ? `Dec 2015 Origination Cohort · Payment Activity thru Mar 2019 · ${fmtInt(totalCount)} Loans`
      : `${fmtInt(totalCount)} Loan Sample`;

    container.innerHTML = `
      <div class="topbar-inner">
        <div class="brand-group">
          <div class="brand-mark" aria-hidden="true">CR</div>
          <div>
            <h1 class="brand-title">Credit Risk Intelligence Platform</h1>
            <div class="brand-sub">
              <span>${escapeHtml(cohortText)}</span>
            </div>
          </div>
        </div>

        <nav class="nav-tabs" role="tablist" aria-label="Analytical sections">
          ${TABS.map(
            (t) => `
            <button
              type="button"
              role="tab"
              class="nav-tab ${state.activeTab === t.id ? 'active' : ''}"
              aria-selected="${state.activeTab === t.id}"
              data-tab="${t.id}"
            >
              ${escapeHtml(t.label)}
            </button>`,
          ).join('')}
        </nav>

        <div class="topbar-actions">
          <span class="pill-status ${isFiltered ? 'filtered' : ''}" title="${escapeHtml(store.getFilterContextSummary())}">
            <span class="dot" style="background:${isFiltered ? 'var(--accent)' : 'var(--positive)'};"></span>
            <span class="tabular">Showing <strong>${fmtInt(filteredCount)}</strong> of ${fmtInt(totalCount)}</span>
            ${isFiltered ? `<span class="badge badge-blue">${activeCount} active</span>` : ''}
          </span>

          <span id="exportMount"></span>

          <button
            type="button"
            class="btn btn-sm"
            id="themeToggleBtn"
            aria-label="Toggle color theme"
            aria-pressed="${theme === 'light'}"
            title="Switch between Dark Research Terminal and Light Mode"
          >
            ${theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>

          <button
            type="button"
            class="btn btn-sm"
            id="fullscreenBtn"
            aria-label="Toggle fullscreen mode"
            aria-pressed="${isFullscreen}"
            title="Toggle fullscreen workspace"
          >
            ${isFullscreen ? 'Exit Fullscreen' : '⛶ Fullscreen'}
          </button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setTab(btn.getAttribute('data-tab'));
      });
    });

    const themeBtn = container.querySelector('#themeToggleBtn');
    themeBtn?.addEventListener('click', () => {
      const next = getActiveTheme() === 'dark' ? 'light' : 'dark';
      setThemePreference(next);
      render();
      if (onThemeChange) onThemeChange(next);
    });

    const fsBtn = container.querySelector('#fullscreenBtn');
    fsBtn?.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore if browser blocks fullscreen
      }
      render();
    });

    const exportMount = container.querySelector('#exportMount');
    if (exportMount) {
      exportRefresh = renderExportMenu(exportMount, store);
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('fullscreenchange', render);
  }

  render();
  return () => {
    render();
    if (exportRefresh) exportRefresh();
  };
}
