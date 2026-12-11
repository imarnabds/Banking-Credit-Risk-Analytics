<div align="center">

# Banking Credit Risk & Loan Portfolio Analytics

### An Interactive Credit Risk Intelligence Platform

*End-to-End Financial Data Engineering · Analytical SQL Warehousing · Interactive Web BI · Portfolio Risk & Recovery Intelligence*

[![Live Platform](https://img.shields.io/badge/Live_Platform-Vercel-0d9488?style=for-the-badge&logo=vercel&logoColor=white)](https://banking-credit-risk-analytics.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/imarnabds/Banking-Credit-Risk-Analytics)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](requirements.txt)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](sql/01_create_schema.sql)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](vite.config.mjs)
[![Power BI](https://img.shields.io/badge/Power_BI-Desktop-F2C811?style=for-the-badge&logo=powerbi&logoColor=black)](powerbi/Executive%20Overview.pbix)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg?style=for-the-badge)](LICENSE)

**[Launch Live Interactive Dashboard](https://banking-credit-risk-analytics.vercel.app/)** · **[Explore GitHub Repository](https://github.com/imarnabds/Banking-Credit-Risk-Analytics)** · **[View Data Dictionary](docs/data_dictionary.csv)**

</div>

---

![Credit Risk Intelligence Platform — Executive Overview](docs/screenshots/01_executive_overview.png)

> **Live Application:** **[https://banking-credit-risk-analytics.vercel.app/](https://banking-credit-risk-analytics.vercel.app/)**  
> Interactive 3-section web analytics platform (`Executive Overview`, `Risk Drivers`, `Loss & Recovery`) backed by 10,000 cleaned and feature-engineered Lending Club loan records (`56` analytical columns, PII excluded from web exports), built alongside the SQL warehouse and Power BI Desktop deliverable.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Business Problem & Objectives](#2-business-problem--objectives)
3. [Feature Implementation Status Matrix](#3-feature-implementation-status-matrix)
4. [Dataset Overview & Cohort Boundaries](#4-dataset-overview--cohort-boundaries)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture & Data Flow](#6-system-architecture--data-flow)
7. [Repository Structure](#7-repository-structure)
8. [Data Engineering, Database Design & SQL Analytics](#8-data-engineering-database-design--sql-analytics)
9. [Interactive Global Filtering System](#9-interactive-global-filtering-system)
10. [Dashboard Sections & Analytical Metrics](#10-dashboard-sections--analytical-metrics)
11. [Advanced Interactive Features](#11-advanced-interactive-features)
12. [Dark Mode, Light Mode & UI/UX Engineering](#12-dark-mode-light-mode--uiux-engineering)
13. [Dashboard Screenshot Gallery](#13-dashboard-screenshot-gallery)
14. [Key Business Insights & Recommendations](#14-key-business-insights--recommendations)
15. [Project Results & Baseline KPI Summary](#15-project-results--baseline-kpi-summary)
16. [Installation & Local Setup](#16-installation--local-setup)
17. [Deployment Architecture](#17-deployment-architecture)
18. [Testing & Analytical Validation](#18-testing--analytical-validation)
19. [Limitations & Future Roadmap](#19-limitations--future-roadmap)
20. [Resume Highlights & Interview Talking Points](#20-resume-highlights--interview-talking-points)
21. [License & Author](#21-license--author)

---

## 1. Project Overview

**Banking Credit Risk & Loan Portfolio Analytics** has evolved from a foundational Python ETL + MySQL + Power BI reporting workflow into an interactive **Credit Risk Intelligence Platform** deployed to production on Vercel.

The project integrates six complementary disciplines into one cohesive workflow:

1. **Financial Data Engineering:** Profiling, cleaning, and validating 151 raw Lending Club loan attributes into a 56-column analytical dataset and PII-scrubbed JSON data shards.
2. **Credit Risk Analytics:** Computing terminal-lifecycle risk metrics (Resolved Charge-Off Rate, Active Delinquency Rate, Pre-Default Principal Collection, Post-Default Recovery Rate, and Estimated Unrecovered Principal).
3. **Relational Database Design:** Modeling a typed `loan_portfolio` fact table in MySQL 8+ with financial `DECIMAL` precision and query-targeted indexes.
4. **Analytical SQL Engineering:** Encoding 12 pre-aggregated SQL views with `NULLIF()` zero-division guards and `HAVING COUNT(*) >= 50` statistical reliability thresholds.
5. **Interactive Business Intelligence:** Delivering both a modular web intelligence platform (with 14 synchronized filter controls, cross-filtering charts, an AlbersUSA SVG choropleth map, drill-down drawers, and filter-aware CSV exports) and a companion Power BI Desktop report.
6. **Executive Decision Support:** Translating segment-level loss drivers and Grade × Purpose exposure hotspots into structured, non-causal analytical insights for underwriting and collections teams.

### End-to-End Workflow

```text
Raw Lending Club Dataset (accepted_2007_to_2018Q4.csv)
   │
   ▼  Python ETL (Notebooks 01–02)
Financial Feature Engineering (10,000 loans × 56 columns)
   │
   ├──► MySQL Data Warehouse (loan_portfolio + 12 SQL Analytical Views) ──► Power BI Desktop (.pbix)
   │
   └──► Python Shard Compiler (src/export_dashboard_data.py)
          │
          ▼  PII-free JSON shards + baseline fixtures
        Interactive Web Dashboard (Vite ES Modules on Vercel) ──► Executive Risk Insights & Exports
```

---

## 2. Business Problem & Objectives

### Core Operational Challenges

When borrowers cease repayment and an institution charges off an outstanding balance, losses directly erode net interest margin and consume capital buffers. This platform addresses three recurring portfolio-risk blind spots:

1. **Disconnected Loan Portfolio Information:** Origination attributes, borrower creditworthiness indicators, active delinquency states, and post-charge-off collections frequently live in separate extracts or disconnected views, preventing risk teams from evaluating exposure and loss simultaneously.
2. **Late Identification of High-Risk Borrower Segments:** Without multi-dimensional slicing across credit grades, subgrades, FICO tiers, DTI brackets, loan terms, and geographies, adverse borrower segments are often flagged only after write-offs materialize.
3. **Limited Visibility into Charge-Off Recovery & Net Loss:** Monitoring gross charge-offs alone ignores principal collected *prior* to default (`total_rec_prncp`) and post-charge-off collections (`recoveries`), obscuring true net principal erosion (`funded_amnt - total_rec_prncp - recoveries`) and collections efficiency across risk tiers.

### Technical Capability to Business Requirement Mapping

| Technical Capability | Implementation Asset | Business Requirement Addressed |
|---|---|---|
| **FICO Segmentation** | `fico_score`, `fico_band`, `vw_fico_risk`, Risk Drivers Section B | Identify borrower credit-quality differences and sub-670 risk cliffs |
| **DTI Segmentation** | `dti_band`, `dti_outlier_flag`, `vw_dti_risk`, FICO × DTI Matrix | Investigate debt-burden-related default risk and compound FICO/DTI vulnerability |
| **Geographic Risk Analysis** | `addr_state`, `vw_state_risk` (`N >= 50`), `UsMapChart.js` | Pinpoint regional risk concentration while suppressing small-sample noise |
| **Loan-Purpose Analysis** | `purpose`, `vw_purpose_risk`, Rate vs. Dollar Loss toggle | Separate high default-rate niches (`Small Business`) from high dollar-loss drivers (`Debt Consolidation`) |
| **Loss & Recovery Analytics** | `vw_recovery_summary`, `vw_loss_concentration`, Waterfall & Heatmap | Reconcile gross charged-off exposure against pre-default principal, recoveries, and net unrecovered loss |
| **Global Synchronized Filtering** | `filterStore.js`, `FilterPanel.js` (14 controls + cross-filtering) | Isolate arbitrary borrower cohorts across all tabs with cascading option counts |
| **Executive Intelligence UI** | 3-tab web app + Power BI `.pbix` + Side-by-Side Comparison | Support daily portfolio monitoring, baseline benchmarking, and audit-ready CSV reporting |

---

## 3. Feature Implementation Status Matrix

Every status below reflects direct inspection of the repository source files, automated test suite, production Vite build, and live Vercel deployment.

| Category | Feature | Implementation Status | Verified Evidence |
|---|---|---|---|
| **Data Engineering** | Python ETL pipeline | **Implemented and verified** | [`Notebooks/01_data_understanding.ipynb`](Notebooks/01_data_understanding.ipynb), [`02_data_cleaning.ipynb`](Notebooks/02_data_cleaning.ipynb), [`03_risk_analysis.ipynb`](Notebooks/03_risk_analysis.ipynb), [`src/export_dashboard_data.py`](src/export_dashboard_data.py) |
| **Feature Engineering** | FICO, DTI & performance categories | **Implemented and verified** | 15 derived columns verified in `Data/processed/loan_portfolio_clean_sample.csv` (10,000 × 56) |
| **Database** | MySQL data warehouse | **Implemented but partially verified** | [`sql/01_create_schema.sql`](sql/01_create_schema.sql), [`02_load_data.sql`](sql/02_load_data.sql), [`03_validation.sql`](sql/03_validation.sql) present; live MySQL server not re-executed during this documentation update |
| **SQL Analytics** | 12 analytical views | **Implemented but partially verified** | [`sql/07_analytical_views.sql`](sql/07_analytical_views.sql); logic reconciled 1:1 in [`metricsEngine.js`](web/src/data/metricsEngine.js) and [`tests/baseline_expected.json`](tests/baseline_expected.json) |
| **Legacy BI** | Power BI Desktop report | **Implemented but partially verified** | [`powerbi/Executive Overview.pbix`](powerbi/Executive%20Overview.pbix) and [`Executive Overview.pdf`](powerbi/Executive%20Overview.pdf) in repo (single-page `.pbix` connects to separate summary views; web app provides unified row-level slicing) |
| **Dashboard** | Executive Overview | **Implemented and verified** | [`OverviewSection.js`](web/src/components/OverviewSection.js); verified live on Vercel |
| **Dashboard** | Risk Drivers | **Implemented and verified** | [`RiskDriversSection.js`](web/src/components/RiskDriversSection.js) Subsections A–H; verified live on Vercel |
| **Dashboard** | Loss & Recovery | **Implemented and verified** | [`LossRecoverySection.js`](web/src/components/LossRecoverySection.js) Subsections A–E; verified live on Vercel |
| **Filtering** | Global slicers | **Implemented and verified** | [`FilterPanel.js`](web/src/components/FilterPanel.js) (12 multi-selects + 2 date-range inputs); verified in UI & tests |
| **Filtering** | Cross-section filter synchronisation | **Implemented and verified** | [`filterStore.js`](web/src/state/filterStore.js) + URL query serialization; verified in `validation.test.mjs` Scenario F |
| **Analytics** | Dynamic KPI calculations | **Implemented and verified** | [`KpiStrip.js`](web/src/components/KpiStrip.js) & [`metricsEngine.js`](web/src/data/metricsEngine.js); 8 KPIs + baseline deltas verified |
| **Analytics** | Drill-down and drill-through | **Implemented and verified** | [`DrilldownDrawer.js`](web/src/components/DrilldownDrawer.js) supporting 6 inspection modes (audited in source & click-wiring) |
| **Visualization** | Interactive charts & US map | **Implemented and verified** | Custom SVG timeline, grade combo, AlbersUSA choropleth (`UsMapChart.js`), waterfall, heatmap; verified live |
| **User Experience** | Dark mode and light mode | **Implemented and verified** | [`theme.css`](web/src/styles/theme.css), [`HeaderBar.js`](web/src/components/HeaderBar.js), [`index.html`](web/index.html); both themes captured live |
| **Interaction** | Smooth animations & reduced motion | **Implemented and verified** | `220ms` cubic ease-out `requestAnimationFrame` KPI counter, CSS transitions, `@media (prefers-reduced-motion: reduce)` |
| **Reporting** | Filter-aware CSV exports & print | **Implemented and verified** | [`ExportMenu.js`](web/src/components/ExportMenu.js) & [`AnalyticalTable.js`](web/src/components/AnalyticalTable.js); PII exclusion & `# Active Filter Context:` verified in tests |
| **Deployment** | Vercel production deployment | **Implemented and verified** | Live at [banking-credit-risk-analytics.vercel.app](https://banking-credit-risk-analytics.vercel.app/) (`vite build` → `dist/`, HTTP 200, 0 console errors) |

---

## 4. Dataset Overview & Cohort Boundaries

**Source:** [Lending Club Loan Data (2007–2018)](https://www.kaggle.com/datasets/wordsforthewise/lending-club) (`accepted_2007_to_2018Q4.csv`, ~1.67 GB raw).

| Dataset Property | Observed Value |
|---|---|
| **Analytical Sample Size** | `10,000` loans (first 10,000 rows ingested from raw CSV) |
| **Raw Source Columns** | `151` (`43` columns had >50% missing values) |
| **Retained Analytical Columns** | `41` source columns |
| **Engineered Features** | `15` derived columns (`56` total columns in `loan_portfolio`) |
| **Origination Cohort (`issue_date`)** | Single cohort: `2015-12-01` (`issue_year = 2015`, `issue_month = 12`, `issue_quarter = 4`) |
| **Payment Activity Window (`last_payment_date`)** | `2015-12-01` to `2019-03-01` across 40 distinct months (`7` loans have `NULL` payment history) |
| **Geographic Coverage** | `49` US state/district codes present (`IA` and `ID` have `0` loans in this sample) |
| **Observed FICO Bands** | `Fair`, `Good`, `Very Good`, `Exceptional` (`Poor` <580 has `0` rows in this sample) |
| **Web Privacy / PII Exclusion** | `emp_title` and `zip_code` are excluded from `web/public/data/` shards and all web CSV exports |

> **Full Schema Reference:** See [`docs/data_dictionary.csv`](docs/data_dictionary.csv) for descriptions and lineage (`Source` vs. `Derived`) across all 56 columns.

---

## 5. Technology Stack

All versions and dependencies below are taken directly from [`requirements.txt`](requirements.txt), [`package.json`](package.json), [`vite.config.mjs`](vite.config.mjs), and verified runtime checks.

| Layer | Technology | Version / Spec | Purpose | Where It Is Used |
|---|---|---|---|---|
| **Data Engineering** | Python | `3.10+` (`3.10.11` tested) | ETL pipeline, cleaning, feature engineering, web shard compiler | [`Notebooks/01–03`](Notebooks/02_data_cleaning.ipynb), [`src/export_dashboard_data.py`](src/export_dashboard_data.py) |
| **Data Engineering** | Pandas & NumPy | `2.2.3` / `2.2.6` | Tabular cleaning, quantile binning, aggregations, consistency checks | [`Notebooks/01–03`](Notebooks/03_risk_analysis.ipynb), [`src/export_dashboard_data.py`](src/export_dashboard_data.py) |
| **EDA & Notebooks** | Jupyter Notebook & Matplotlib | `7.4.4` / `3.10.3` | Exploratory profiling, EDA plotting, reproducible pipeline execution | [`Notebooks/`](Notebooks/01_data_understanding.ipynb) |
| **Database** | MySQL | `8.0+` | Relational fact table (`DECIMAL(15,4)` / `DECIMAL(12,2)`), window functions, 12 views | [`sql/01–07`](sql/07_analytical_views.sql) |
| **Desktop BI** | Power BI Desktop | `.pbix` | Legacy interactive executive report & static PDF export | [`powerbi/Executive Overview.pbix`](powerbi/Executive%20Overview.pbix) |
| **Web Frontend** | Vanilla JavaScript (ES2020+) | Modular ESM | Zero-framework reactive store, SQL-aligned metrics engine, SVG charts, tables, drawers | [`web/src/`](web/src/main.js) |
| **Styling & UX** | Custom CSS3 Design System | CSS Variables + Grid | Dark/Light themes, responsive breakpoints, print stylesheet, reduced-motion support | [`web/src/styles/theme.css`](web/src/styles/theme.css) |
| **Map Geometry** | `d3-geo`, `topojson-client`, `us-atlas` | `^3.1.1` / `^3.1.0` / `^3.0.1` | Build-time generation of pre-projected AlbersUSA SVG paths (`usStatesGeo.js`) | [`src/build_us_geo.mjs`](src/build_us_geo.mjs), [`UsMapChart.js`](web/src/components/UsMapChart.js) |
| **Build & Bundler** | Vite | `^6.2.0` (`6.4.6` built) | Dev server (`:5173`), preview server (`:4173`), production bundling to `dist/` | [`vite.config.mjs`](vite.config.mjs), [`package.json`](package.json) |
| **Testing** | Node.js Test Runner (`node:test`) | Node `v24.18.0` tested | Automated KPI reconciliation, cascading facets, URL sync, cross-filter & export tests | [`tests/validation.test.mjs`](tests/validation.test.mjs) |
| **Deployment** | Vercel & GitHub | Static Production | Automated static hosting of `dist/` at `banking-credit-risk-analytics.vercel.app` | Production deployment (`main` branch) |

---

## 6. System Architecture & Data Flow

### End-to-End Platform Architecture

```mermaid
flowchart TD
    classDef source fill:#334155,stroke:#64748b,stroke-width:1.5px,color:#f8fafc;
    classDef py fill:#1d4ed8,stroke:#60a5fa,stroke-width:1.5px,color:#ffffff;
    classDef sql fill:#0e7490,stroke:#22d3ee,stroke-width:1.5px,color:#ffffff;
    classDef web fill:#0f766e,stroke:#2dd4bf,stroke-width:1.5px,color:#ffffff;
    classDef pbi fill:#ca8a04,stroke:#facc15,stroke-width:1.5px,color:#0f172a;
    classDef deploy fill:#1e293b,stroke:#14b8a6,stroke-width:2px,color:#f8fafc;

    A["1. Public Lending Club Dataset\n(accepted_2007_to_2018Q4.csv · 151 cols)"]:::source
    B["2. Python Ingestion & Cleaning\n(Notebooks 01 & 02 · 10,000 rows)"]:::py
    C["3. Financial Feature Engineering\n(15 derived fields · 56-col CSV)"]:::py

    A --> B --> C

    subgraph Warehouse["MySQL Data Warehouse & BI Legacy Path"]
        direction TB
        D[("4. MySQL Fact Table\ncredit_risk_analytics.loan_portfolio")]:::sql
        E["5. 12 Analytical SQL Views\n(sql/07_analytical_views.sql)"]:::sql
        P["Power BI Desktop\n(Executive Overview.pbix)"]:::pbi
        D --> E --> P
    end

    subgraph WebPlatform["Interactive Credit Risk Intelligence Platform"]
        direction TB
        F["6. Dashboard Data-Access Layer\n(export_dashboard_data.py → 4 JSON Shards → dataLoader.js)"]:::web
        G["7. Global Filter & Calculation Layer\n(filterStore.js + metricsEngine.js)"]:::web
        H["8. Executive Overview\n(OverviewSection.js)"]:::web
        I["9. Risk Drivers\n(RiskDriversSection.js)"]:::web
        J["10. Loss & Recovery\n(LossRecoverySection.js)"]:::web
        K["11. Vercel Static Deployment\n(vite build → dist/ → banking-credit-risk-analytics.vercel.app)"]:::deploy

        F --> G
        G --> H
        G --> I
        G --> J
        H --> K
        I --> K
        J --> K
    end

    C -->|LOAD DATA LOCAL INFILE| D
    C -->|PII-Free JSON Export + Baseline Tests| F
```

### Dashboard Internal Data Flow

```mermaid
flowchart LR
    classDef step fill:#0f1b2e,stroke:#14b8a6,stroke-width:1.5px,color:#f1f5f9;
    classDef state fill:#15253e,stroke:#38bdf8,stroke-width:1.5px,color:#f1f5f9;

    U["User Interaction\n(Slicer, Date Range, Chart Click, Table, Theme)"]:::step
    S["Global Filter State\n(filterStore.js + URL Query Params)"]:::state
    F["Filtered Records & Leave-One-Out Facets\n(Memoized 24-entry LRU-style Cache)"]:::state
    M["KPI & Segment Aggregation\n(metricsEngine.js: 8 KPIs, Matrix, Waterfall)"]:::step
    R["Reactive UI Rendering\n(KpiStrip, SVG Charts, US Map, Tables, Drawer)"]:::step
    I["Analytical Interpretation & Export\n(Dynamic Insights, Baseline Deltas, Filter-Stamped CSV)"]:::step

    U --> S --> F --> M --> R --> I
    R -.->|Click Bar / Map State / Heatmap Cell| U
```

---

## 7. Repository Structure

```text
Banking-Credit-Risk-Analytics/
├── Data/                                   # Data workspace (large/generated CSVs git-ignored)
│   ├── raw/                                # Place accepted_2007_to_2018Q4.csv here (excluded)
│   ├── processed/                          # Output of Notebook 02 (loan_portfolio_clean_sample.csv)
│   └── analytics/                          # 9 summary CSVs + kpi_definitions.csv from Notebook 03
├── Notebooks/                              # Sequential Python notebooks
│   ├── 01_data_understanding.ipynb         # Raw profiling, missing-value & duplicate checks
│   ├── 02_data_cleaning.ipynb              # 41-col selection, imputation, 15 derived features
│   └── 03_risk_analysis.ipynb              # Portfolio KPIs, segment tables & EDA plots
├── sql/                                    # Sequential MySQL 8+ scripts
│   ├── 01_create_schema.sql                # credit_risk_analytics DB + loan_portfolio table
│   ├── 02_load_data.sql                    # LOAD DATA LOCAL INFILE with NULLIF() guards
│   ├── 03_validation.sql                   # 15 post-load integrity & null-count queries
│   ├── 04_portfolio_kpis.sql               # 18 standalone KPI queries (incl. window median)
│   ├── 05_credit_risk_analysis.sql         # 10 segmented default-risk & recovery queries
│   ├── 06_loss_recovery.sql                # 9 loss, exposure, and Grade × Purpose queries
│   └── 07_analytical_views.sql             # 12 analytical views consumed by BI tools
├── src/                                    # Build & data compilation scripts
│   ├── export_dashboard_data.py            # Compiles PII-free JSON shards + baseline_expected.json
│   └── build_us_geo.mjs                    # Generates AlbersUSA SVG paths in usStatesGeo.js
├── web/                                    # Interactive Credit Risk Intelligence Platform
│   ├── index.html                          # Zero-FOUC theme boot script & app mount
│   ├── public/
│   │   ├── favicon.svg
│   │   └── data/                           # meta.json + loans-part-0..3.json (2,500 rows/shard)
│   └── src/
│       ├── main.js                         # Bootstrap, layout shell, store subscription
│       ├── data/
│       │   ├── dataLoader.js               # Parallel shard fetch & immutable record hydration
│       │   ├── metricsEngine.js            # SQL-aligned KPIs, aggregations, waterfall, CSV builder
│       │   └── usStatesGeo.js              # Pre-projected 50 states + DC AlbersUSA geometry
│       ├── state/
│       │   └── filterStore.js              # Global filter state, cascading facets, URL sync, cache
│       ├── components/
│       │   ├── HeaderBar.js                # Tabs, status pill, theme toggle, fullscreen, export
│       │   ├── FilterPanel.js              # 12 multi-selects + 2 date-range inputs + chips
│       │   ├── KpiStrip.js                 # 8 animated KPI cards with formulas & baseline deltas
│       │   ├── OverviewSection.js          # Executive Overview charts, comparison & tables
│       │   ├── RiskDriversSection.js       # Subsections A–H risk factor analysis
│       │   ├── LossRecoverySection.js      # Waterfall, recovery bars, heatmap, loan explorer
│       │   ├── UsMapChart.js               # Interactive SVG choropleth map & top-states panel
│       │   ├── AnalyticalTable.js          # Searchable, sortable, paginated table + CSV export
│       │   ├── DrilldownDrawer.js          # 6-mode slide-over drill-down & loan forensic drawer
│       │   └── ExportMenu.js               # Filtered CSV, Summary CSV, Print/PDF, Copy URL
│       ├── styles/theme.css                # Dark & Light tokens, responsive grids, print CSS
│       └── utils/dom.js                    # HTML escaping, download trigger, debounce, theme prefs
├── tests/                                  # Automated verification suite
│   ├── baseline_expected.json              # SQL-reconciled expectations across 6 scenarios + grades
│   └── validation.test.mjs                 # 7 node:test assertions covering ETL/UI logic
├── powerbi/                                # Legacy Power BI assets
│   ├── Executive Overview.pbix             # Power BI Desktop report
│   ├── Executive Overview.pdf              # Static PDF export
│   └── dashboard_screenshot.png            # Original Power BI dashboard screenshot
├── docs/                                   # Architecture, data dictionary & screenshots
│   ├── architecture.md                     # Original pipeline architecture diagram
│   ├── schema_diagram.md                   # Fact table + 12 analytical views ER diagram
│   ├── data_dictionary.csv                 # Complete 56-column schema reference
│   ├── business_insights_report.md         # Executive insights narrative
│   ├── audit_report.md                     # Pipeline audit report
│   ├── technical_audit_and_plan.md         # Platform modernization audit & design plan
│   └── screenshots/                        # 12 live production screenshots (01–12)
├── package.json                            # Node scripts (dev, build, preview, test) & devDeps
├── vite.config.mjs                         # Vite root (`web/`), outDir (`dist/`), ES2020 target
├── requirements.txt                        # Pinned Python dependencies
└── LICENSE                                 # MIT License
```

---

## 8. Data Engineering, Database Design & SQL Analytics

### Python ETL & Feature Engineering (`Notebooks/01–02`)

1. **Ingestion & Profiling (`01_data_understanding.ipynb`):** Reads the first `10,000` rows from `Data/raw/accepted_2007_to_2018Q4.csv` (`151` columns), confirms `0` duplicate rows and `0` duplicate loan `id` values, and profiles `43` high-null (>50% missing) attributes.
2. **Column Selection (`02_data_cleaning.ipynb`):** Subsets to `41` core analytical columns covering loan terms, borrower credit history, loan status, and cumulative cash-flow fields (`total_pymnt`, `total_rec_prncp`, `total_rec_int`, `recoveries`, `out_prncp`).
3. **Domain-Aligned Missing Value Treatment:**
   - `emp_length` (`549` nulls): Filled with `'Unknown'` while keeping numeric `emp_length_years` as `NULL` (`NaN`) rather than `0`, avoiding false equivalence with `< 1 year`.
   - `revol_util` (`5` nulls): Median-imputed (`50.8%`) to preserve distribution.
   - `last_pymnt_d` / `last_payment_date` (`7` nulls): Retained natively as `NULL` (`NaT`) for loans with no recorded payment history.
4. **15 Engineered Financial Features:**
   - **Credit Quality:** `fico_score` (`(fico_range_low + fico_range_high) / 2`), `fico_band` (`Poor`, `Fair`, `Good`, `Very Good`, `Exceptional`).
   - **Debt Burden:** `dti_band` (`0-10`, `10-20`, `20-30`, `30-40`, `40+`), `dti_outlier_flag` (`1` where `dti > 100`; `1` record flagged in sample).
   - **Loan & Employment Parsing:** `term_months` (`36` or `60`), `emp_length_years` (`0` for `< 1 year`, `10` for `10+ years`).
   - **Lifecycle & Default Classification:** `performance_category` (`Paid`, `Performing`, `Early Delinquency`, `Serious Delinquency`, `Charged Off`), `default_flag` (`0.0` for Paid, `1.0` for Charged Off, `NULL` for unresolved), `resolved_flag` (`1` for terminal states, `0` for active), `delinquent_flag` (`1` for Grace Period / Late statuses).
   - **Temporal Fields:** `issue_date`, `issue_year`, `issue_month`, `issue_quarter`, `last_payment_date`.

### MySQL Data Warehouse & 12 Analytical Views (`sql/01–07`)

- **Database & Fact Table (`sql/01_create_schema.sql`):** `credit_risk_analytics.loan_portfolio` uses a denormalized 56-column fact-table layout to eliminate join overhead on read-heavy aggregations, storing principal/recovery cash flows in `DECIMAL(15,4)` and loan amounts in `DECIMAL(12,2)` to avoid floating-point rounding drift.
- **Analytical Views (`sql/07_analytical_views.sql`):** Twelve views push aggregation down to MySQL, guarding every rate division with `NULLIF(..., 0)` and applying `HAVING COUNT(*) >= 50` in `vw_purpose_risk` and `vw_state_risk`:

| SQL View | Grouping Dimension | Key Output Metrics |
|---|---|---|
| `vw_portfolio_kpis` | Portfolio total (single row) | 18 KPIs including window-function `median_annual_inc`, `resolved_charge_off_rate`, `estimated_unrecovered_principal` |
| `vw_grade_risk` | `grade` (`A`–`G`) | `total_loans`, `charged_off_loans`, `fully_paid_loans`, `resolved_charge_off_rate`, `avg_loan_amount`, `avg_int_rate`, `avg_fico` |
| `vw_fico_risk` | `fico_band` | Same risk schema ordered by `MIN(fico_score) DESC` |
| `vw_dti_risk` | `dti_band` | Same risk schema ordered numerically (`0-10` through `40+`) |
| `vw_term_risk` | `term` (`36` vs `60 months`) | Same risk schema comparing duration risk |
| `vw_purpose_risk` | `purpose` (`HAVING COUNT(*) >= 50`) | Ranked by `resolved_charge_off_rate DESC` |
| `vw_state_risk` | `addr_state` (`HAVING COUNT(*) >= 50`) | Ranked by `resolved_charge_off_rate DESC` |
| `vw_home_ownership_risk` | `home_ownership` | Asset-backing risk (`RENT`, `OWN`, `MORTGAGE`) |
| `vw_verification_risk` | `verification_status` | Risk comparison across verification tiers |
| `vw_employment_risk` | `emp_length` | Tenure risk comparison including `Unknown` |
| `vw_recovery_summary` | Charged-off loans (`WHERE loan_status = 'Charged Off'`) | `original_exposure`, `principal_recovered`, `interest_recovered`, `total_recoveries`, `recovery_rate_pct`, `estimated_net_loss_pct` |
| `vw_loss_concentration` | `grade × purpose` (Charged-off only) | `charged_off_loans`, `original_exposure`, `total_recoveries`, `estimated_loss` |

### Web Data Compilation Layer (`src/export_dashboard_data.py`)

To power real-time, arbitrary multi-filter slicing in the browser without requiring a live MySQL backend on static hosting, `export_dashboard_data.py` compiles `loan_portfolio_clean_sample.csv` into dictionary-encoded JSON shards under `web/public/data/` (`meta.json` + `loans-part-0.json` through `loans-part-3.json` at 2,500 rows/shard), stripping `emp_title` and `zip_code` while verifying `non_co_rec == 0` and generating `tests/baseline_expected.json`.

---

## 9. Interactive Global Filtering System

Unlike the earlier pre-aggregated prototype (where disconnected summary views prevented full cross-filtering), the web platform runs a centralized reactive state engine in [`web/src/state/filterStore.js`](web/src/state/filterStore.js) paired with [`web/src/components/FilterPanel.js`](web/src/components/FilterPanel.js).

### Supported Filter Controls (14 Controls Across 13 Dimensions)

| Visibility | Slicer / Filter Control | Underlying Field | URL Param | Control Behavior & Sample Coverage |
|---|---|---|---|---|
| **Quick (Always Visible)** | **Credit Grade** | `grade` | `grade` | Multi-select (`A`–`G`, 7 options) |
| **Quick (Always Visible)** | **Loan Status** | `loan_status` | `status` | Searchable multi-select (6 statuses: `Fully Paid`, `Current`, `In Grace Period`, `Late (16-30 days)`, `Late (31-120 days)`, `Charged Off`) |
| **Quick (Always Visible)** | **FICO Band** | `fico_band` | `fico` | Multi-select (`Fair`, `Good`, `Very Good`, `Exceptional`; `Poor` has 0 rows in sample) |
| **Quick (Always Visible)** | **Loan Purpose** | `purpose` | `purpose` | Searchable multi-select across 12 human-formatted purposes |
| **Quick (Always Visible)** | **Loan Term** | `term_months` | `term` | Multi-select (`36 months`, `60 months`) |
| **Expanded Drawer** | **Issue Year** | `issue_year` | `yr` | Multi-select (`2015`; labeled `Single cohort` because all 10k rows originated Dec 2015) |
| **Expanded Drawer** | **Subgrade** | `sub_grade` | `sub` | Searchable multi-select across 35 subgrades (`A1`–`G5`) |
| **Expanded Drawer** | **DTI Band** | `dti_band` | `dti` | Multi-select (`0-10`, `10-20`, `20-30`, `30-40`, `40+`) |
| **Expanded Drawer** | **State** | `addr_state` | `state` | Searchable multi-select across 49 observed codes (`IA`, `ID` absent in sample) |
| **Expanded Drawer** | **Employment Length** | `emp_length` | `emp` | Searchable multi-select across 12 tenure labels (`< 1 year` to `10+ years`, `Unknown`) |
| **Expanded Drawer** | **Home Ownership** | `home_ownership` | `home` | Multi-select (`MORTGAGE`, `OWN`, `RENT`) |
| **Expanded Drawer** | **Income Verification** | `verification_status` | `verif` | Multi-select (`Not Verified`, `Source Verified`, `Verified`) |
| **Expanded Drawer** | **Issue Date Range** | `issue_date` | `id_min`, `id_max` | Native date inputs bounded to `2015-12-01` (Dec 2015 cohort) |
| **Expanded Drawer** | **Last Payment Date Range** | `last_payment_date` | `lp_min`, `lp_max` | Native date inputs bounded `2015-12-01` to `2019-03-01` (filters out 7 null-date rows when bounded) |

### Filtering Architecture & User Workflows

- **Global Filter Synchronisation & URL State:** Every slicer change updates `filterStore` and serializes active filters plus the active tab (`?tab=drivers&grade=C&term=60`) into the URL via `window.history.replaceState`. Switching between **Executive Overview**, **Risk Drivers**, and **Loss & Recovery** preserves the exact active slice, and URLs copied via **Export → Copy Shareable Filtered URL** reopen directly to the same state (sanitizing invalid query values).
- **Cascading Leave-One-Out Facet Counts:** For any slicer dimension $D$, `getFacetOptions()` evaluates all *other* active filters and cross-filters (`skipKey: D.key`), displaying exact remaining record counts beside each option. Currently selected options that become incompatible with another filter remain visible with a red `0` count so analysts immediately see why zero records match.
- **Active Filter Management:**
  - **Expand/Collapse Panel:** Primary 5 quick slicers stay visible; `Expand All Filters (+8 Slicers & Dates)` reveals the remaining 7 multi-select dimensions and 2 date-range pairs (`Collapse Filters (13)` hides them).
  - **Searchable Multi-Select Popovers:** Automatically enabled whenever `options.length >= 6` or `searchable: true`, with `Select All` (adds currently visible matches) and per-dimension `Clear` / `Clear (N)` triggers.
  - **Active Filter Chips & Global Reset:** Active filters render as removable pills (`Active: Credit Grade: C ×`, `Loan Term: 60 months ×`, `Selection: ... ×`), accompanied by a `Showing X of 10,000` header pill and a `Reset All Filters` button.
- **Filter-Aware KPIs & Zero-Match Handling:**
  - *Example:* Selecting `Credit Grade = C` narrows the portfolio from `10,000` loans (`19.24%` charge-off rate) to `2,873` loans (`$43.11M` exposure, `21.70%` charge-off rate). Adding `Loan Term = 60 months` narrows further to `978` loans (`$19.72M` exposure, `30.65%` charge-off rate, `+11.41 pp vs baseline`, `$3.66M` charged-off exposure, `8.93%` recovery rate).
  - *Zero-Match Empty State:* Selecting conflicting filters (e.g., `Grade = A` + `Subgrade = C1`) triggers a clean `.empty-state` panel across all three sections with a `Reset All Filters` action button, sets KPI counts to `0` and rates/scores to `—`, and updates Dynamic Portfolio Interpretation to advise broadening filters.

---

## 10. Dashboard Sections & Analytical Metrics

### A. Executive Overview (`OverviewSection.js` + `KpiStrip.js`)

Provides an immediate portfolio health check across eight top-level KPI cards (each equipped with a `?` formula tooltip, contextual subtitle, and live `vs baseline` delta badge whenever filters are active):

| KPI Card | Baseline Value | Exact Formula / Scope | Business Question Answered |
|---|---|---|---|
| **Total Loans** | `10,000` | `COUNT(id)` (`8,902 resolved · 1,098 active`) | How large is the active loan cohort? |
| **Funded Exposure** | `$151.04M` | `SUM(funded_amnt)` (Avg funded: `$15,104`) | What total capital is committed in this slice? |
| **Avg Interest Rate** | `12.30%` | `AVG(int_rate)` (Avg DTI `19.51%`, Med inc `$68.0K`) | What gross pricing yield does the slice carry? |
| **Avg FICO Score** | `697.9` | `AVG(fico_score)` unweighted midpoint | What is the baseline borrower credit quality? |
| **Resolved Charge-Off Rate** | `19.24%` | `Charged Off / (Fully Paid + Charged Off)` (`1,713 / 8,902`) | What share of completed loans defaulted? |
| **Charged-Off Exposure** | `$27.13M` | `SUM(funded_amnt WHERE Charged Off)` (`1,713` loans) | How much original principal was written off? |
| **Total Recoveries** | `$2.32M` | `SUM(recoveries)` (`Principal collected: $8.11M`) | How much post-default cash was recovered? |
| **Recovery Rate** | `8.57%` | `SUM(recoveries) / SUM(funded_amnt)` on Charged Off | What percentage of defaulted principal was recouped? |

**Visuals & Controls in Executive Overview:**
- **Dynamic Portfolio Interpretation Banner:** Automatically regenerates segment bullet points (top exposure grade, highest default rate grade/purpose, top loss purpose, top risk state with `>=20` resolved loans, recovery summary) for any active slice.
- **Portfolio Activity Over Time (Last Payment Date):** Tracks payment activity from Dec 2015 through Mar 2019 (distinct from the single Dec 2015 origination cohort), with `Monthly` / `Yearly` granularity, `Volume` / `Funded $` / `Default %` metric switch, `Line` (area) / `Bar` toggle, `Labels`, `CSV`, and backing `Table` toggle.
- **Portfolio Composition & Charge-Off Rate by Grade:** Dual-axis SVG combo chart (`Absolute $` vs `% Share`, `Combo` vs `Bars`, `Labels On/Off`, `Legend On/Off`, `Table`), click-to-cross-filter by Grade, and `A (A1–A5)`–`G (G1–G5)` subgrade drill-down buttons.
- **Loan Status Distribution:** Clickable horizontal distribution across all 6 loan statuses with `CSV` export and active delinquency rate (`6.74%` across 1,098 active loans).
- **Loan Purpose Contribution:** Switchable across `Exposure`, `Volume`, `Default %`; `Abs` vs `% Share`; `Top 5` / `Top 10` / `All`; backing `Table`; click-to-cross-filter; and `Grades` drill-down.
- **US Portfolio Geography & Regional Credit Risk (`UsMapChart.js`):** Interactive AlbersUSA SVG choropleth map with `Charge-Off Rate`, `Funded Exposure`, `Loan Volume`, and `Recovery Rate` metric modes, `N >= 50` SQL reliability toggle, hover tooltips, and `Top States` ranking sidebar.
- **Side-by-Side Portfolio Comparison:** Compare `Filtered vs. Baseline`, `Compare Two Grades` (any `Grade A–G` vs `A–G`), or view the explicit single-cohort disclosure under `Compare Issue Years`.

### B. Risk Drivers (`RiskDriversSection.js`)

Systematically isolates eight borrower and loan risk dimensions (Subsections A–H):

| Sub-Section | Risk Dimension | What Is Measured & Calculated | Visualization & Interaction | Business Question Answered |
|---|---|---|---|---|
| **A** | **Credit Grade & Subgrade Risk** | `resolved_charge_off_rate`, `charged_off_exposure`, `funded_exposure`, `total_loans`, avg rate & FICO across `A`–`G` and `A1`–`G5` | Segmented bar list + metric toggles + inline Subgrades table + Drilldown Drawer | Do risk tiers rank-order default likelihood monotonically? |
| **B** | **FICO Band Risk** | `resolved_charge_off_rate` by `fico_band` (`Fair`–`Exceptional`) + mean `fico_score` and `int_rate` by `loan_status` | Risk-colored horizontal bars + `Average FICO Score by Loan Status` table | Where are the sharpest credit-score default cliffs? |
| **C** | **DTI Band Risk** | `resolved_charge_off_rate` by `dti_band` (`0-10` to `40+`), count/share of high-DTI (`>=30%`), and `FICO × DTI` cross-tab default rates | Horizontal bars + `FICO Mix` drill-down + `FICO Band × DTI Band` risk matrix | Does higher debt burden compound risk within the same FICO tier? |
| **D** | **Loan Purpose Risk** | `resolved_charge_off_rate` vs `estimated_loss` and `funded_exposure` across 12 purposes | Sortable bar list (`Top 5` / `All`), `Rate vs. Scale Distinction` banner, `Table`, `Grade Mix` drill-down | Which purposes have the highest failure rate vs. largest dollar loss? |
| **E** | **Geographic Risk** | State-level `resolved_charge_off_rate`, exposure, volume, and recovery rate (`49` active codes) | Interactive AlbersUSA SVG choropleth (`UsMapChart.js`) + expandable complete State Risk `AnalyticalTable` | Which states concentrate defaults above the 19.24% baseline? |
| **F** | **Loan Term Risk** | `resolved_charge_off_rate`, volume, funded exposure, avg rate, recovery rate, and status mix (`36m` vs `60m`) | Clickable term comparison cards with 4-segment lifecycle status progress bar | How severely does extending amortization to 60 months raise defaults? |
| **G1** | **Home Ownership Risk** | `resolved_charge_off_rate`, volume, funded exposure, avg FICO across `RENT`, `OWN`, `MORTGAGE` | Risk-colored horizontal bars with click-to-cross-filter | Do renters default more frequently than mortgage holders? |
| **G2** | **Employment Length Risk** | `resolved_charge_off_rate`, volume, funded exposure across 12 tenure categories (`< 1 yr` to `10+ yrs`, `Unknown`) | Risk-colored horizontal bars with click-to-cross-filter | Does employment tenure—or missing employment history—signal risk? |
| **H** | **Income Verification Risk** | `resolved_charge_off_rate`, volume, funded exposure across `Verified`, `Source Verified`, `Not Verified` | Horizontal bars + explicit methodological note on risk-based underwriting selection | Why do verified loans show higher raw default rates in observational data? |

### C. Loss & Recovery (`LossRecoverySection.js`)

Focuses exclusively on charged-off principal erosion, collections effectiveness, and loan-level forensics:

1. **A. Charged-Off Principal Loss Reconciliation (Waterfall):** Reconciles `$27.13M` (`100.0%`) original funded exposure on charged-off loans less `$8.11M` (`29.9%`) principal repaid *before* default (`total_rec_prncp`) and `$2.32M` (`8.6%`) post-charge-off gross recoveries (`recoveries`), leaving `$16.69M` (`61.5%`) in estimated unrecovered principal.
2. **B. Weighted Recovery Rate by Segment:** Switches dynamically across `Grade`, `Purpose`, `Term`, and `States (5+)` (`>=5` charged-off loans), computing weighted `SUM(recoveries) / SUM(funded_amnt)` rather than unweighted segment averages.
3. **C. Loss Concentration Heatmap (`Grade × Purpose`):** Interactive intensity matrix supporting `Est. Net Loss`, `Charged-Off $`, and `CO Loans`. Clicking any Grade column header sorts loan purposes by that grade; clicking a purpose opens Grade Mix; clicking any cell opens contributing charged-off loans in the Drilldown Drawer.
4. **D. Collections Effectiveness & Exposure Reconciliation Table:** Grade-by-grade financial breakdown (`Charged-Off Loans`, `Charged-Off Exp`, `Pre-CO Principal`, `Post-CO Recoveries`, `Recovery Rate`, `Est. Unrec. Principal`, `Net Loss %`) reconciling strictly to the **Portfolio Total** row, with CSV export and a timing-constraint note (raw data provides cumulative `recoveries` without installment-level recovery dates).
5. **E. Detailed Loan-Level Explorer (PII-Free):** Paginated, searchable, sortable table over the filtered slice with quick status scope pills (`All`, `Charged Off`, `Fully Paid`, `Current`, `Delinquent`) and click-through to individual loan forensic panels.

---

## 11. Advanced Interactive Features

| Feature | How to Access | What Happens When Used |
|---|---|---|
| **Source-Aware Chart Cross-Filtering** | Click any bar in Grade, Loan Status, Purpose, FICO, DTI, Home Ownership, Employment, Verification, Term Card, or State on the US Map | Narrows global KPIs and all *other* charts/tables to that selection while keeping sibling categories visible inside the source visual; click again or click `Clear Chart Selection` to release |
| **Slide-Over Drill-Down & Drill-Through Drawer** | Click `A (A1–A5)`–`G (G1–G5)` buttons, `Subgrades`, `Grades` / `Grade Mix`, `FICO Mix`, `Inspect [State] Details`, any Heatmap cell, Collections table row, or Loan Explorer row | Opens a 680px slide-over drawer preserving active filter context across 6 views: Grade→Subgrades, State Composition, Purpose→Grades, DTI→FICO, Grade×Purpose Loans, or Individual Loan Forensics (with one-click global slicer promotion) |
| **Searchable Analytical Tables** | Toggle `Table` on Timeline, Grade, or Purpose charts; click `Show Complete State Risk Table`; or scroll to Section E on Loss & Recovery | Renders `AnalyticalTable.js` with 150ms debounced full-row search, numeric-aware column sorting (`▲`/`▼`), `10/25/50/100` page-size selector, pagination controls, optional totals row, and CSV download |
| **Top-N & Chart Configuration Controls** | Use segmented control pills (`Top 5`, `Top 10`, `All`; `Abs` vs `% Share`; `Combo` vs `Bars`; `Line` vs `Bar`; `Labels`; `Legend`; `N ≥ 50 filter`) | Re-aggregates and re-renders the visualization instantaneously within the current filter context |
| **Filter-Aware Data & Report Exports** | Click `Export` in the top bar (or `CSV` on individual charts/tables) | Downloads PII-free CSVs stamped with `# Active Filter Context: ...` (`credit_risk_filtered_portfolio.csv` across 25 columns, `credit_risk_executive_summary.csv`, or table-specific CSVs), triggers browser `Print / PDF`, or copies a shareable filtered URL |
| **Side-by-Side Portfolio Comparison** | Scroll to the bottom card of `Executive Overview` and switch `Filtered vs. Baseline`, `Compare Two Grades`, or `Compare Issue Years` | Computes absolute differences (pp / `$` / score) and `% Change` across 8 metrics with semantic positive/negative coloring |

---

## 12. Dark Mode, Light Mode & UI/UX Engineering

- **Dual Theme Architecture:** Defined via CSS custom properties under `html[data-theme="dark"]` (default: `#070e1a` financial terminal navy-slate canvas, `#0f1b2e` cards, `#14b8a6` teal & `#22d3ee` cyan accents) and `html[data-theme="light"]` (`#f3f6fa` slate canvas, `#ffffff` cards, `#0d9488` teal & `#0284c7` sky accents).
- **Zero-FOUC Theme Switching & Persistence:** An inline script in [`web/index.html`](web/index.html) reads `localStorage.getItem('crp_theme')` before stylesheets render; clicking `☀ Light` / `☾ Dark` in the top bar updates `data-theme`, saves preference via `setThemePreference()`, and re-syncs charts seamlessly.
- **Responsive Multi-Device Breakpoints:**
  - **Desktop (`>=1024px` / `>=1200px`):** Sticky header, 5-column quick slicers, 4-column advanced slicers, 8-column KPI strip (`>=1200px`), and 12-column asymmetric chart grids (`span-7/5`, `span-8/4`).
  - **Tablet (`640px–1023px`):** 2-column slicer grids and 4-column KPI strip.
  - **Mobile (`<640px`):** Static top header, full-width stacked navigation tabs, single-column slicers, and 2-column KPI grid with zero horizontal page overflow (verified at `390×844`).
- **Animations & Reduced Motion:** `KpiStrip.js` smoothly interpolates KPI values over `220ms` using `requestAnimationFrame` cubic ease-out (`1 - (1 - t)^3`), bar fills ease over `260ms`, and views/popovers enter via `fadeSlideUp` (`140–200ms`). Both CSS (`@media (prefers-reduced-motion: reduce)`) and JS (`prefersReducedMotion()`) disable motion when requested by the OS.
- **Loading, Empty, Error & Print States:** Displays `.boot-shell` spinner during shard fetch, graceful `Retry` card on network failure, `.empty-state` reset banner on zero-match filters, `Escape`-key closing & `focus-visible` outlines for accessibility, and a dedicated `@media print` stylesheet hiding interactive controls for clean PDF export.

---

## 13. Dashboard Screenshot Gallery

All screenshots below were captured directly from the live production application at **[https://banking-credit-risk-analytics.vercel.app/](https://banking-credit-risk-analytics.vercel.app/)** and are stored in [`docs/screenshots/`](docs/screenshots/).

### 1. Executive Overview & 8-Card KPI Strip (Dark Mode)
![Executive Overview](docs/screenshots/01_executive_overview.png)
*Sticky navigation bar, 8 baseline KPI cards (`10,000` loans, `$151.04M` exposure, `19.24%` charge-off rate, `8.57%` recovery rate), live Dynamic Portfolio Interpretation, and Portfolio Activity Over Time.*

### 2. Expanded Global Filter Panel & Searchable Multi-Select Slicers
![Global Filter Panel](docs/screenshots/02_global_filter_panel.png)
*All 13 portfolio dimensions expanded (`Issue Year`, `Subgrade`, `DTI Band`, `State`, `Employment Length`, `Home Ownership`, `Income Verification`, plus `Issue Date` and `Last Payment Date` ranges) with the searchable `State` dropdown showing per-state loan counts.*

### 3. Active Filter Chips & Synchronized Baseline Deltas
![Active Filter Chips](docs/screenshots/03_active_filter_chips.png)
*Filtering to `Credit Grade: C` + `Loan Term: 60 months` narrows the portfolio to `978 of 10,000` loans, displays removable active chips, and updates KPI delta indicators (`30.65%` default rate, `+11.41 pp vs baseline`) and dynamic insights.*

### 4. Risk Drivers — Credit Grade & Subgrade Progression
![Risk Drivers](docs/screenshots/04_risk_drivers.png)
*Monotonic risk separation from Grade A (`4.89%`) to Grade G (`55.88%`) with inline `C1–C5` subgrade breakdown.*

### 5. FICO Band & DTI Band Risk Analysis (`FICO × DTI` Matrix)
![FICO Risk Analysis](docs/screenshots/05_fico_risk_analysis.png)
*Side-by-side FICO band default rates (`26.80%` Fair vs `4.76%` Exceptional), Average FICO Score by Loan Status table, DTI bands, and the `FICO Band × DTI Band` cross-tabulation matrix.*

### 6. Geographic Risk Map (Interactive AlbersUSA Choropleth)
![Geographic Risk Map](docs/screenshots/06_geographic_risk_map.png)
*Interactive US choropleth highlighting regional charge-off concentration under the `N >= 50` SQL reliability filter (`OK 39.47%`, `LA 28.32%`, `AR 25.00%`, `MS 25.00%`, `KS 24.29%`).*

### 7. Loan Purpose Analysis — Default Rate vs. Absolute Dollar Loss
![Loan Purpose Analysis](docs/screenshots/07_loan_purpose_analysis.png)
*Separates highest default propensity (`Small Business 26.14%`) from largest total estimated loss (`Debt Consolidation $10.91M` across 1,078 charged-off loans).*

### 8. Loss & Recovery — Waterfall Reconciliation & Segment Recovery
![Loss and Recovery](docs/screenshots/08_loss_recovery.png)
*4-step principal loss waterfall reconciling `$27.13M` charged-off exposure less `$8.11M` pre-default principal and `$2.32M` post-default recoveries (`$16.69M` estimated net loss), alongside weighted recovery rates by grade (`6.87%`–`9.74%`).*

### 9. Loss Concentration Heatmap (`Grade × Purpose`) & Collections Table
![Loss Concentration Heatmap](docs/screenshots/09_loss_concentration_heatmap.png)
*Clickable `Grade × Purpose` loss concentration matrix (`Grade D × Debt Consolidation $3.06M`, `Grade C × Debt Consolidation $2.99M`) paired with the Grade Collections Effectiveness reconciliation table.*

### 10. Dark Mode — Executive Overview Charts & Subgrade Controls
![Dark Mode](docs/screenshots/10_dark_mode.png)
*Dark Research Terminal palette highlighting the Grade Exposure vs. Default Rate dual-axis combo chart and clickable Loan Status Distribution.*

### 11. Light Mode — Executive Light Theme
![Light Mode](docs/screenshots/11_light_mode.png)
*High-contrast Light Theme (`☾ Dark` toggle active, persisted via `localStorage`) displaying the full header, global slicers, 8 KPI cards, and Dynamic Portfolio Interpretation.*

### 12. Mobile Responsive View (`390 × 844`)
![Mobile Responsive View](docs/screenshots/12_mobile_responsive.png)
*Mobile viewport showing stacked navigation tabs, vertical slicer layout, 2-column KPI grid, and zero horizontal overflow.*

<details>
<summary><strong>Legacy Power BI Desktop Preview (powerbi/dashboard_screenshot.png)</strong></summary>

![Legacy Power BI Dashboard](powerbi/dashboard_screenshot.png)

*Original Power BI Desktop single-page report (`powerbi/Executive Overview.pbix`) retained in the repository for desktop BI reference.*

</details>

---

## 14. Key Business Insights & Recommendations

> **Methodological Caveat:** All findings below are observational patterns derived exclusively from the **10,000-record December 2015 Lending Club analytical sample** (`8,902` resolved loans, `1,098` active/unresolved loans). Associations reported here do not establish causation and should be validated across the full multi-million-record portfolio before setting operational credit policy.

### Verified Findings & Exploratory Recommendations Matrix

| Analytical Theme | Observed Evidence (10,000-Loan Sample) | Business Implication | Potential Exploratory Action |
|---|---|---|---|
| **Credit Grade Separation** | Resolved charge-off rate increases monotonically from **Grade A (`4.89%`, 87/1,780)** to **Grade G (`55.88%`, 19/34)**; **Grade C** drives the largest charged-off dollar exposure (**`$8.22M`**, `21.70%`) | Internal credit grading accurately rank-orders default propensity, while high-volume mid-tiers (`B`, `C`, `D`) generate the bulk of dollar write-offs | Evaluate risk-adjusted pricing margins and origination caps on Grades E–G (`42.48%`–`55.88%` default), and tighten mid-grade (`C`/`D`) loss-mitigation reviews |
| **FICO Risk Thresholds** | **Fair FICO (580–669)** defaults at **`26.80%`** (`435/1,623` resolved) vs **`19.04%`** for **Good (670–739)**, **`8.39%`** for **Very Good (740–799)**, and **`4.76%`** for **Exceptional (800+)** | The `7.76 pp` jump between Good and Fair—and `18.41 pp` spread vs Very Good—marks sub-670 FICO as a major risk boundary | Assess stricter compensating factors (lower DTI caps, shorter terms) for applicants below FICO `670` |
| **Loan Term Duration** | **60-month loans** (`2,948` total, `1,875` resolved) exhibit a **`36.16%`** charge-off rate (`$13.70M` CO exposure) vs **`14.73%`** for **36-month loans** (`7,052` total, `7,027` resolved) | Extended 60-month maturities show **2.45×** the resolved default rate of 36-month loans alongside larger average loan size (`$20,699` vs `$12,766`) | Evaluate restricting 60-month product eligibility to stronger credit grades/FICO tiers or adjusting term-specific rate spreads |
| **Loan Purpose Rate vs. Scale** | **Small Business** has the highest default rate (**`26.14%`**, 101 loans, 88 resolved); **Debt Consolidation** drives **`$17.56M`** CO exposure (**`$10.91M`** est. net loss, `21.30%` rate) | High proportional default risk (`Small Business`, `Vacation 22.39%`, `Medical 22.12%`) differs from total dollar-loss scale (`Debt Consolidation` + `Credit Card $3.43M`) | Separate underwriting policy tracks: targeted financial/collateral review for small-business applications vs. portfolio concentration controls on debt consolidation |
| **Geographic Concentration** | Among states with `>=50` loans (`vw_state_risk` threshold), **OK (`39.47%`)**, **LA (`28.32%`)**, **AR (`25.00%`)**, **MS (`25.00%`)**, and **KS (`24.29%`)** exceed the `19.24%` baseline | Regional macroeconomic exposure creates localized default clusters materially above the national sample average | Test localized DTI overlays or regional exposure monitoring in elevated-default states while respecting sample-size thresholds |
| **Income Verification Observation** | **Verified** loans show **`24.53%`** resolved default (`avg FICO 689.4`, `avg rate 14.03%`) vs **`18.83%`** Source Verified and **`15.18%`** Not Verified (`avg FICO 710.0`, `avg rate 10.74%`) | Raw verification status correlates positively with defaults due to **risk-based verification selection**—higher-risk borrowers are routed to verification | Avoid interpreting higher verified default rates as verification failure; audit selection rules and model verification impact conditional on Grade, FICO, and DTI |
| **Post-Charge-Off Recovery** | Across **`1,713`** charged-off loans (`$27.13M` funded exposure), **`$8.11M`** (`29.90%`) was repaid before default and **`$2.32M`** (**`8.57%`**) post-default, leaving **`$16.69M`** (`61.54%`) unrecovered | Post-default collections recoup fewer than 9 cents per dollar of charged-off funded exposure; prevention outweighs post-default recovery | Benchmark collections vendor performance across Grades B–D (`$19.84M` combined CO exposure) and test earlier pre-charge-off delinquency intervention |
| **Loss Concentration (`Grade × Purpose`)** | Top estimated net loss cells: **`Grade D × Debt Consolidation` (`$3.06M`)**, **`Grade C × Debt Consolidation` (`$2.99M`)**, **`Grade E × Debt Consolidation` (`$1.78M`)**, **`Grade B × Debt Consolidation` (`$1.62M`)** | Just four `Grade × Purpose` intersections account for **`$9.45M`** (**`56.6%`**) of all `$16.69M` estimated unrecovered principal | Prioritize underwriting and collections experiments on Grade C–E debt consolidation loans where dollar-loss leverage is highest |

---

## 15. Project Results & Baseline KPI Summary

All metrics below reconcile across Python notebooks (`03_risk_analysis.ipynb`), SQL views (`sql/07_analytical_views.sql`), `tests/baseline_expected.json`, and the live web application for the **10,000-record analytical sample**:

| Metric | Verified Sample Baseline | Exact / Additional Context |
|---|---:|---|
| **Analytical Sample** | `10,000 loans` | `8,902` resolved (`7,189` Fully Paid, `1,713` Charged Off) · `1,098` active (`74` delinquent) |
| **Final Analytical Columns** | `56` | `41` source columns + `15` derived features (`emp_title`, `zip_code` excluded in web/CSV exports) |
| **Funded Exposure** | `$151.04M` | `$151,044,375.00` exact (`loan_amnt == funded_amnt` across all 10k rows; avg `$15,104.44`) |
| **Average Interest Rate** | `12.30%` | `12.2960%` unweighted mean across portfolio |
| **Average FICO Score** | `697.9` | `697.8515` unweighted mean midpoint |
| **Median Annual Income** | `$68,000` | Computed via `ROW_NUMBER()` window median in SQL & `computeMedian()` in JS |
| **Resolved Charge-Off Rate** | `19.24%` | `1,713 / 8,902` (`19.2429%` exact) |
| **Charged-Off Exposure** | `$27.13M` | `$27,129,625.00` original funded principal on `1,713` defaulted loans |
| **Pre-Default Principal Collected** | `$8.11M` | `$8,110,639.79` (`29.90%` of charged-off funded exposure) |
| **Total Recoveries** | `$2.32M` | `$2,324,537.34` post-charge-off gross collections |
| **Recovery Rate** | `8.57%` (`8.6%` rounded 1dp) | `$2,324,537.34 / $27,129,625.00` (`8.5683%` exact) |
| **Estimated Unrecovered Principal** | `$16.69M` | `$16,694,447.87` (`61.54%` estimated net loss rate on charged-off exposure) |

---

## 16. Installation & Local Setup

### Prerequisites

- **Python** `3.10+` (`pip`, `venv`)
- **Node.js** (`v24.18.0` tested) & **npm** (`11.16.0` tested)
- **MySQL Server** `8.0+` (for the relational warehouse & SQL views)
- **Power BI Desktop** (optional, to open [`powerbi/Executive Overview.pbix`](powerbi/Executive%20Overview.pbix))

### 1. Clone the Repository

```bash
git clone https://github.com/imarnabds/Banking-Credit-Risk-Analytics.git
cd Banking-Credit-Risk-Analytics
```

### 2. Data Setup

1. Download `accepted_2007_to_2018Q4.csv` from the [Kaggle Lending Club Loan Data](https://www.kaggle.com/datasets/wordsforthewise/lending-club) dataset (~1.67 GB, excluded from Git via `.gitignore`).
2. Place the raw CSV at:

```text
Data/raw/accepted_2007_to_2018Q4.csv
```

### 3. Python Pipeline & Shard Compilation

```bash
python -m venv .venv

# Windows (PowerShell / CMD)
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
jupyter notebook
```

Execute the notebooks in sequential order:

| Step | Notebook / Script | Generated Output |
|---:|---|---|
| 1 | `Notebooks/01_data_understanding.ipynb` | Raw profiling & data quality report |
| 2 | `Notebooks/02_data_cleaning.ipynb` | `Data/processed/loan_portfolio_clean_sample.csv` & `docs/data_dictionary.csv` |
| 3 | `Notebooks/03_risk_analysis.ipynb` | 9 summary CSVs + `kpi_definitions.csv` under `Data/analytics/` |
| 4 | `python src/export_dashboard_data.py` | `web/public/data/meta.json`, `loans-part-0..3.json`, and `tests/baseline_expected.json` |

### 4. MySQL Database Setup

```bash
mysql -u your_username -p < sql/01_create_schema.sql
```

Update the local file path on line 9 of [`sql/02_load_data.sql`](sql/02_load_data.sql) using forward slashes (even on Windows), then load, validate, and build the 12 analytical views:

```sql
LOAD DATA LOCAL INFILE 'C:/path/to/Banking-Credit-Risk-Analytics/Data/processed/loan_portfolio_clean_sample.csv'
```

```bash
mysql --local-infile=1 -u your_username -p < sql/02_load_data.sql
mysql -u your_username -p < sql/03_validation.sql
mysql -u your_username -p < sql/07_analytical_views.sql
```

*(Optional exploratory query suites: [`sql/04_portfolio_kpis.sql`](sql/04_portfolio_kpis.sql), [`sql/05_credit_risk_analysis.sql`](sql/05_credit_risk_analysis.sql), and [`sql/06_loss_recovery.sql`](sql/06_loss_recovery.sql).)*

### 5. Interactive Web Dashboard Setup

> **Environment Variables:** None required. The web dashboard runs purely client-side over the static JSON shards in `web/public/data/`. (On Windows PowerShell with restricted script policies, invoke `npm.cmd` instead of `npm`.)

```bash
# Install frontend & test dependencies
npm install

# Run automated analytical validation tests
npm test

# Start local Vite dev server at http://localhost:5173
npm run dev
```

*(Optional: run `node src/build_us_geo.mjs` if regenerating [`web/src/data/usStatesGeo.js`](web/src/data/usStatesGeo.js) from `us-atlas`.)*

### 6. Production Build & Local Preview

```bash
# Compile static production assets into dist/
npm run build

# Preview the production bundle locally at http://localhost:4173
npm run preview
```

---

## 17. Deployment Architecture

- **Production URL:** **[https://banking-credit-risk-analytics.vercel.app/](https://banking-credit-risk-analytics.vercel.app/)**
- **GitHub Integration & Production Branch:** Connected to [`imarnabds/Banking-Credit-Risk-Analytics`](https://github.com/imarnabds/Banking-Credit-Risk-Analytics) on the `main` branch (`origin/main`).
- **Build Configuration ([`vite.config.mjs`](vite.config.mjs) & [`package.json`](package.json)):**
  - **Root Directory:** `.` (Vite resolves application root to `web/` and public static assets to `web/public/`).
  - **Build Command:** `npm run build` (`vite build`).
  - **Output Directory:** `dist/` (`sourcemap: false`, `target: 'es2020'`).
  - **Environment Variables & Security:** No database passwords, API keys, or secrets are required or bundled in the client application. Static shards omit `emp_title` and `zip_code`.
- **Deployment & Verification Workflow:**
  1. Push verified updates to `origin/main` (or deploy `dist/` via Vercel Git integration / CLI).
  2. Vercel runs `vite build`, emitting `dist/index.html` and hashed static JS/CSS assets alongside `/data/meta.json` and `/data/loans-part-0..3.json`.
  3. Post-deploy verification confirms HTTP `200`, `0` network/console errors, exact `10,000`-record hydration, Dark/Light theme switching, and mobile responsiveness on the live URL.

---

## 18. Testing & Analytical Validation

### Observed Verification Results (Run in This Session)

| Check / Suite | Command / Method | Result | Scope & Notes |
|---|---|---|---|
| **Automated Validation Suite** | `npm test` (`node --test tests/*.test.mjs`) | **7 / 7 Passed** (`1.44s`) | Tested on Node `v24.18.0`; reconciles `dataLoader.js`, `metricsEngine.js`, and `filterStore.js` against [`tests/baseline_expected.json`](tests/baseline_expected.json) |
| **Production Bundle Build** | `npm run build` (`vite build`) | **Passed** (`489ms`) | `19 modules transformed`; produced `dist/index.html` (`1.20 kB`), CSS (`16.38 kB`), JS (`258.53 kB` / `77.31 kB` gzip) |
| **CSV Baseline Audit** | Python script over `loan_portfolio_clean_sample.csv` | **Passed** | Independently verified all Grade, FICO, DTI, Term, Home Ownership, Verification, Employment, Status, Purpose, and Grade × Purpose figures |
| **Live Production Browser Verification** | Inspected `https://banking-credit-risk-analytics.vercel.app/` | **Passed** | Verified HTTP `200`, `0` failed requests out of 8, `0` console errors, Scenario A & C metrics, Dark/Light modes, and `390×844` mobile fit |
| **MySQL Validation Scripts** | [`sql/03_validation.sql`](sql/03_validation.sql) (15 checks) | **Present; not re-executed here** | SQL checks exist in repo; live MySQL instance was not connected during this documentation update |

### Automated Validation Scenarios (`tests/validation.test.mjs`)

| Scenario | Test Coverage | Expected & Verified Behaviour |
|---|---|---|
| **Dataset Integrity & PII Exclusion** | `Dataset Integrity & PII Exclusion` | Confirms `10,000` unique loan `id`s and verifies `emp_title` and `zip_code` are absent from `meta.catCols` and hydrated records |
| **No Filters (Scenario A)** | `Unfiltered baseline reconciles with baseline_expected.json` | All 25 summary KPIs and all 7 Grades (`A`–`G`) reconcile within `<= 0.02` against SQL/Python baseline; confirms weighted recovery rate (`8.57%`) differs from unweighted grade mean |
| **Grade C Selected (Scenario B)** | `Grade C filter + Cascading Subgrade options` | Returns `2,873` loans (`$43.11M`, `21.70%` charge-off); cascading facets narrow `Subgrade` options exclusively to `['C1', 'C2', 'C3', 'C4', 'C5']` |
| **Grade C + 60 Months (Scenario C)** | `Combined filtering & Waterfall reconciliation` | Returns `978` loans (`$19.72M`, `30.65%` charge-off); confirms 4-step waterfall satisfies `exposure - pre_co_principal - recoveries == estimated_unrecovered_principal` |
| **Fair FICO + Debt Consolidation + Charged Off (Scenario D)** | `Multi-filter loss metrics` | Returns `302` loans (`$4.67M` CO exposure, `$432.8K` recoveries, `9.28%` recovery rate, `$2.85M` est. net loss) |
| **Zero Matching Records (Scenario E)** | `Conflicting 0-record combination + Reset` | Selecting `Grade = A` + `Subgrade = C1` returns `0` loans, safe `0` KPIs, empty-state insight message, and clean restoration to baseline on `resetAllFilters()` |
| **Cross-Tab, URL Sync, Cross-Filter & CSV (Scenario F)** | `Cross-tab persistence & PII-safe CSV` | Filter slice (`978` loans) persists across tabs; URL round-trip strips `BOGUS_GRADE`; source-aware cross-filter keeps sibling context (`978` in source chart while KPIs narrow); CSV stamps `# Active Filter Context:` and excludes PII |

---

## 19. Limitations & Future Roadmap

### Genuinely Implemented Today
- End-to-end Python ETL (`01`–`03`) + shard compiler (`export_dashboard_data.py`) producing a `10,000`-loan, `56`-column dataset.
- MySQL 8+ schema (`sql/01_create_schema.sql`), loader, validation checks, ad-hoc analytical queries (`04`–`06`), and 12 pre-aggregated views (`07_analytical_views.sql`).
- Interactive 3-section Vercel web dashboard with 14 synchronized filter controls, cascading facets, URL state sync, cross-filtering, 6-mode slide-over drill-down drawer, Dark/Light themes, responsive layout, filter-aware CSV exports, and 7/7 passing `node:test` integration checks.
- Legacy Power BI Desktop report (`powerbi/Executive Overview.pbix`).

### Current Limitations
- **Sample Size & Single Origination Cohort:** The dataset covers the first `10,000` rows of the Kaggle CSV, all originated in **December 2015** (`issue_year = 2015`), preventing multi-year vintage origination comparisons (`Compare Issue Years` explicitly discloses this constraint).
- **Small-Cell & Unobserved Segments:** `Poor` FICO (`<580`) and states `IA`/`ID` have `0` records in this sample; `dti_band 40+` contains only `8` loans (`7` resolved), and `renewable_energy` contains `4` loans.
- **Unresolved Active Portfolio (`1,098` loans):** `10.98%` of loans (`1,024` Current, `74` Delinquent) have not yet reached a terminal state as of the March 2019 snapshot.
- **Static JSON Backend & Cumulative Recovery Timing:** The deployed web app queries static client-side JSON shards rather than a live MySQL API, and raw Lending Club `recoveries` lack installment-level collection timestamps.
- **Legacy `.pbix` Constraints:** `powerbi/Executive Overview.pbix` was originally wired to disconnected SQL summary views and requires manual re-binding to the base fact table to match the unified cross-filtering of the web platform.

### Planned Future Enhancements
- **Probability of Default (PD) Modeling:** Train Logistic Regression / XGBoost classifiers on `default_flag` (`8,902` resolved records) with out-of-time validation and calibration scoring.
- **Full-Dataset Scaling & Pipeline Orchestration:** Scale Python ETL to the full multi-million-row Lending Club archive (e.g., chunked Parquet/DuckDB or PySpark) orchestrated via Apache Airflow DAGs.
- **Cloud Database & API Layer:** Migrate MySQL to managed cloud infrastructure (AWS RDS / Cloud SQL) behind a parameterized REST or GraphQL analytics API.
- **Containerization & CI/CD:** Add `Dockerfile`, `docker-compose.yml`, and GitHub Actions running `npm test`, `npm run build`, `sqlfluff`, and headless notebook validation on pull requests.
- **Portfolio Stress Testing & Vintage Curves:** Add loss-rate shock simulation (`PD × LGD` sensitivity) and cumulative charge-off vintage curves across multi-year originations.

---

## 20. Resume Highlights & Interview Talking Points

### Resume Bullet Points

**Banking Credit Risk & Loan Portfolio Analytics** | *Python · SQL · MySQL · JavaScript (Vite) · Power BI* · [Live App](https://banking-credit-risk-analytics.vercel.app/)
- Built an end-to-end credit risk analytics pipeline transforming raw Lending Club loan records (`151` columns) into a clean `10,000`-loan, `56`-column analytical dataset with `15` domain-engineered features (`fico_band`, `dti_band`, `performance_category`, `default_flag`, `resolved_flag`), identifying drivers behind a **`19.24%`** resolved charge-off rate on **`$151.04M`** funded exposure.
- Designed a MySQL 8+ `loan_portfolio` data warehouse (`DECIMAL(15,4)` financial precision, targeted indexing) and authored **12 SQL analytical views** incorporating `NULLIF()` zero-division guards, window-function medians, and `HAVING COUNT(*) >= 50` sample thresholds.
- Engineered and deployed an interactive **Credit Risk Intelligence Platform** on Vercel (`ES2020` modules, custom SVG charts, AlbersUSA choropleth map, Dark/Light themes) featuring **14 synchronized global filter controls**, leave-one-out cascading facets, source-aware cross-filtering, a 6-mode drill-down drawer, and PII-free filter-stamped CSV exports.
- Established an automated `node:test` validation suite (`7/7` passing) reconciling front-end KPI, waterfall, and cross-filter calculations within `0.02` against SQL and Python baseline benchmarks.

### Interview Talking Points

1. **Why this project was built:** To move beyond static credit reports and answer the practical risk question—*where in the loan portfolio is principal being lost, why, and how much is recovered*—within one end-to-end engineering and BI workflow.
2. **Why Python was used for ETL:** Python + Pandas enabled reproducible column subsetting (`151 → 41`), auditable domain-driven imputation (`emp_length` preserved as `'Unknown'` with `NULL` numeric years; `revol_util` median-imputed; `last_payment_date` nulls preserved), and automated shard compilation (`src/export_dashboard_data.py`).
3. **Why MySQL was selected:** MySQL 8+ provides production-representative `DECIMAL` fixed-point arithmetic, window functions (`ROW_NUMBER()` for portable medians), indexing, and database views as first-class analytical contracts.
4. **Why SQL views were used instead of putting all aggregation logic in Power BI:** Pushing group-bys, `NULLIF()` zero-division safety, and `HAVING COUNT(*) >= 50` noise filtering into SQL views separates business definitions from presentation and keeps BI queries lightweight.
5. **Why a denormalized fact table was selected:** For a `10,000`-row, read-heavy analytical workload, a single wide `loan_portfolio` fact table eliminates join overhead while remaining trivial to normalize into a star schema (`dim_borrower`, `dim_date`, `fact_loans`) at higher volumes.
6. **How resolved charge-off rate is defined:** Computed strictly over terminal loans (`Charged Off / (Fully Paid + Charged Off)` = `1,713 / 8,902` = `19.24%`), excluding the `1,098` unresolved active/delinquent loans so ongoing accounts do not artificially dilute default rates.
7. **How recovery rate and net loss are calculated:** Recovery rate divides cumulative post-charge-off `recoveries` by original charged-off `funded_amnt` (`$2.32M / $27.13M` = `8.57%`), while estimated unrecovered principal reconciles `funded_amnt - total_rec_prncp - recoveries` (`$16.69M`, `61.54%`) so pre-default principal repayments (`$8.11M`) are explicitly credited.
8. **How global dashboard filters work:** `filterStore.js` maintains a single reactive state synced to URL query parameters, uses leave-one-out evaluation (`skipKey`) for cascading option counts, excludes the originating chart (`ignoreSource`) during cross-filtering so sibling bars stay clickable, and caches up to 24 filter bundles in memory.
9. **How analytical results are validated:** Through three layers—Python notebook consistency assertions (`total_pymnt` sum checks, `resolved + unresolved == 10,000`), SQL validation queries (`sql/03_validation.sql`), and `npm test` (`tests/validation.test.mjs`) comparing `metricsEngine.js` outputs against `tests/baseline_expected.json`.
10. **What would change when scaling to millions of records:** Replace the wide table with a partitioned star schema, process raw CSVs incrementally with DuckDB/PySpark orchestrated by Airflow, move aggregation behind a server-side SQL/API endpoint instead of loading JSON shards into browser memory, and materialize summary cubes for sub-second slicing.

---

## 21. License & Author

This project is licensed under the **MIT License** — see [`LICENSE`](LICENSE) for details.

**Arnab Das**  
Data & Risk Analytics | SQL · Python · MySQL · Power BI · Web BI

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/imarnabds)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/arnabdas05/)
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:ad.arnab03@gmail.com)
