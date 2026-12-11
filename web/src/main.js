/**
 * Credit Risk Intelligence Platform — Main Entry Point.
 * Loads sharded dataset, initializes synchronized filterStore, mounts header, filter panel,
 * KPI strip, active section view, drilldown drawer, and sample disclaimer footer.
 */

import { loadPortfolioDataset } from './data/dataLoader.js';
import { createFilterStore } from './state/filterStore.js';
import { renderHeaderBar } from './components/HeaderBar.js';
import { renderFilterPanel } from './components/FilterPanel.js';
import { renderKpiStrip } from './components/KpiStrip.js';
import { createDrilldownDrawer } from './components/DrilldownDrawer.js';
import { createOverviewSection } from './components/OverviewSection.js';
import { createRiskDriversSection } from './components/RiskDriversSection.js';
import { createLossRecoverySection } from './components/LossRecoverySection.js';
import { escapeHtml } from './utils/dom.js';

async function bootstrap() {
  const root = document.getElementById('app');
  if (!root) return;

  try {
    const dataset = await loadPortfolioDataset('/data');
    const store = createFilterStore(dataset);

    root.innerHTML = `
      <div class="app-shell">
        <header class="topbar" id="headerMount"></header>
        <main class="workspace">
          <div id="filterMount"></div>
          <div id="kpiMount"></div>
          <div id="sectionMount"></div>
          <footer class="disclaimer-footer" role="contentinfo">
            <span>
              <strong>Sample Data Disclaimer:</strong> Analysis based on a 10,000-record analytical sample of publicly available Lending Club loan data. Findings are exploratory and should be validated against the full dataset before operational lending decisions.
            </span>
            <span>
              Cohort: Dec 2015 Origination (Activity thru Mar 2019) · 56 source columns (PII excluded)
            </span>
          </footer>
        </main>
        <div id="drawerMount"></div>
      </div>
    `;

    const headerMount = document.getElementById('headerMount');
    const filterMount = document.getElementById('filterMount');
    const kpiMount = document.getElementById('kpiMount');
    const sectionMount = document.getElementById('sectionMount');
    const drawerMount = document.getElementById('drawerMount');

    const drawer = createDrilldownDrawer(drawerMount, store);
    let activeTabRendered = null;
    let refreshSection = () => {};

    function mountActiveSection() {
      const tab = store.getState().activeTab;
      if (tab === activeTabRendered) {
        refreshSection();
        return;
      }
      activeTabRendered = tab;
      if (tab === 'drivers') {
        refreshSection = createRiskDriversSection(sectionMount, store, drawer);
      } else if (tab === 'recovery') {
        refreshSection = createLossRecoverySection(sectionMount, store, drawer);
      } else {
        refreshSection = createOverviewSection(sectionMount, store, drawer);
      }
    }

    const refreshHeader = renderHeaderBar(headerMount, store, {
      onThemeChange: () => {
        // CSS custom properties handle dark/light seamlessly; re-sync section charts if needed
        mountActiveSection();
      },
    });
    const refreshFilters = renderFilterPanel(filterMount, store);
    const refreshKpis = renderKpiStrip(kpiMount, store);
    mountActiveSection();

    store.subscribe((_state, reason) => {
      refreshHeader();
      refreshFilters(reason);
      if (reason !== 'ui') {
        refreshKpis();
        mountActiveSection();
      }
    });
  } catch (err) {
    root.innerHTML = `
      <div class="workspace">
        <div class="empty-state" role="alert">
          <h2 class="section-title">Unable to Load Portfolio Analytics Data</h2>
          <p class="section-desc">${escapeHtml(err?.message || 'Unexpected error while hydrating dataset shards.')}</p>
          <button type="button" class="btn btn-primary" onclick="window.location.reload()">Retry</button>
        </div>
      </div>
    `;
  }
}

bootstrap();
