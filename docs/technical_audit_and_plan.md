# Phase 1 Technical Audit & Implementation Plan

## 1. Existing Features & Components
- **Data Pipeline (`Notebooks/01–03`):** Reads `Data/raw/accepted_2007_to_2018Q4.csv`, samples 10,000 Dec-2015 Lending Club loans across 56 cleaned/engineered columns to [`Data/processed/loan_portfolio_clean_sample.csv`](../Data/processed/loan_portfolio_clean_sample.csv), and exports 9 summary tables to `Data/analytics/`.
- **MySQL Analytical Layer (`sql/01–07`):** Stores `loan_portfolio` and 12 pre-aggregated SQL views (`vw_portfolio_kpis`, `vw_grade_risk`, `vw_fico_risk`, `vw_dti_risk`, `vw_term_risk`, `vw_purpose_risk`, `vw_state_risk`, `vw_home_ownership_risk`, `vw_verification_risk`, `vw_employment_risk`, `vw_recovery_summary`, `vw_loss_concentration`).
- **Power BI Assets (`powerbi/`):** Includes [`Executive Overview.pbix`](../powerbi/Executive%20Overview.pbix), [`credit_risk_theme.json`](../powerbi/credit_risk_theme.json), [`dax_measures.dax`](../powerbi/dax_measures.dax), and [`powerbi_redesign_guide.md`](powerbi_redesign_guide.md).
- **Current Web App (`powerbi/dashboard_redesign_preview.html`):** Deployed as static `index.html` on Vercel project `banking-credit-risk-analytics` (`prj_D3RvpLGdiUbapSTRjeaNrTX0k7B3`, `https://banking-credit-risk-analytics.vercel.app/`). Renders 3 tabs (Executive Overview, Risk Drivers, Loss & Recovery) from embedded 3D aggregate cubes (`CUBE`).
- **Verified Baseline Metrics (10,000 loans):** Funded Exposure `$151,044,375.00` (`$151.04M`, `loan_amnt == funded_amnt`), Avg Interest Rate `12.30%`, Avg FICO `697.85` (`697.9`), Resolved Loans `8,902`, Charged-Off Loans `1,713`, Resolved Charge-Off Rate `19.24%`, Charged-Off Exposure `$27,129,625.00` (`$27.13M`), Principal Recovered `$8,110,639.79`, Interest Recovered `$4,496,999.35`, Total Recoveries `$2,324,537.34` (`$2.32M`), Recovery Rate `8.57%` (`8.6%`), Estimated Unrecovered Principal `$16,694,447.87` (`$16.69M`, `61.54%` net loss).

## 2. Current Limitations
1. **Pre-aggregated cube architecture:** `CUBE` only slices `Purpose`, `FICO`, `DTI`, `Home Ownership`, and `Verification` by `Grade × Term`. `State` and `Employment Length` ignore filters completely, and loan-level search/sort/drill-through/CSV export is impossible.
2. **Missing visual depth:** No interactive US geographic choropleth map, no time-series trend chart, no segment comparison mode, no chart-level controls (Top N / sort / % vs $ / CSV export), and no detailed expandable tables.
3. **Single light theme:** No Dark Mode / Light Mode switcher or persistent preference without FOUC.
4. **Monolithic single file:** Styles, markup, data, and rendering sit in one 730-line HTML file without modular boundaries or automated validation tests.

## 3. Missing Filtering & Dataset Boundary Findings
- **Missing Global Slicers (11 of 13 requested):** `Issue Date`, `Issue Year`, `Subgrade`, `Loan Status`, `FICO Band`, `DTI Band`, `Loan Purpose`, `State`, `Employment Length`, `Home Ownership`, and `Income Verification` are absent; no cascading dependent options, searchable multi-select dropdowns, active filter chips, `Showing X of Y loans` counter, or URL query parameter sync.
- **Exact Dataset Constraints Observed in `loan_portfolio_clean_sample.csv`:**
  - `issue_date` (`2015-12-01`) and `issue_year` (`2015`) contain **1 single cohort value** across all 10,000 rows (`issue_month = 12`, `issue_quarter = 4`). Therefore, multi-year origination comparison is explicitly surfaced as unavailable for this sample, while **`last_payment_date`** (`2015-12-01` to `2019-03-01`, 40 distinct months, 7 nulls) provides genuine monthly/yearly lifecycle trend analysis and date-range filtering.
  - `fico_band` contains 4 observed bands (`Fair`, `Good`, `Very Good`, `Exceptional`; `Poor` has 0 rows in sample).
  - `addr_state` contains 49 distinct codes (`IA` and `ID` have 0 loans in sample).
  - `emp_title` (free text, 5,622 values) and `zip_code` (`190xx`) are excluded from the web payload and exports to prevent exposing potentially identifying borrower details.

## 4. Proposed Component Architecture
- **Python Data Compiler (`src/export_dashboard_data.py`):** Converts `Data/processed/loan_portfolio_clean_sample.csv` into PII-scrubbed, dictionary-encoded JSON shards under `web/public/data/` (`meta.json` + 4 data shards) plus `tests/baseline_expected.json` reconciled against `sql/07_analytical_views.sql` and `Data/analytics/*.csv`.
- **Frontend Build (`package.json`, `vite.config.mjs`, `web/`):** Lightweight Vite-bundled ES-module application with zero heavy runtime chart/animation dependencies:
  - `web/src/state/filterStore.js`: centralized reactive filter state, cascading option pruning, URL query sync, cross-filter chart selections, memoized row index cache.
  - `web/src/data/dataLoader.js`: parallel shard loader + fast typed column/object hydration.
  - `web/src/data/metricsEngine.js`: exact SQL-aligned KPIs, weighted means, waterfall reconciliation, Grade × Purpose matrix, comparison deltas, dynamic insight generator, CSV/report exporters.
  - `web/src/data/usStatesGeo.js`: pre-projected US 50-state + DC geographic SVG paths for interactive choropleth map.
  - `web/src/components/`: `HeaderBar.js`, `FilterPanel.js`, `KpiStrip.js`, `OverviewSection.js`, `RiskDriversSection.js`, `LossRecoverySection.js`, `UsMapChart.js`, `DrilldownModal.js`, `AnalyticalTable.js`, `ComparisonPanel.js`, `ExportMenu.js`.
  - `web/src/styles/theme.css`: Dark Mode (Bloomberg/financial terminal navy-slate + teal/cyan) & Light Mode design tokens, zero-FOUC theme initialization script, smooth reduced-motion-safe animations, full desktop/tablet/mobile responsiveness.

## 5. Required Changes to Data Processing
- Preserve `Data/processed/loan_portfolio_clean_sample.csv` and `Data/analytics/*.csv` unchanged.
- Add `src/export_dashboard_data.py` to produce reproducible static JSON shards (`web/public/data/`) and exact SQL/Python baseline validation fixtures.

## 6. Deployment Implications
- Existing Vercel project `banking-credit-risk-analytics` (`prj_D3RvpLGdiUbapSTRjeaNrTX0k7B3`) and production domain `https://banking-credit-risk-analytics.vercel.app/` are preserved.
- `vite build` outputs production static assets to `dist/`.
- All changes are committed and pushed to GitHub (`origin/main`), and `dist/` is deployed to production on `prj_D3RvpLGdiUbapSTRjeaNrTX0k7B3` and verified live.
