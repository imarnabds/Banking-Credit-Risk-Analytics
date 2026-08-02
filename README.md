# Banking Credit Risk & Loan Portfolio Analytics

*An end-to-end data engineering and business intelligence solution for financial risk assessment*

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Power BI](https://img.shields.io/badge/Power_BI-F2C811?style=for-the-badge&logo=powerbi&logoColor=black)
![Pandas](https://img.shields.io/badge/Pandas-150458?style=for-the-badge&logo=pandas&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg?style=for-the-badge)
![Last Updated](https://img.shields.io/badge/Last_Updated-August_2026-3b82f6?style=for-the-badge)

---

![Power BI Dashboard](powerbi/dashboard_screenshot.png)

> **Screenshot:** Executive overview page of the Power BI dashboard, showing portfolio KPIs, charge-off rates by grade, geographic risk distribution, and recovery analysis. Open `powerbi/Executive Overview.pbix` in Power BI Desktop to explore the full interactive report.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Business Problem](#2-business-problem)
3. [Project Objectives](#3-project-objectives)
4. [Project Highlights](#4-project-highlights)
5. [Dataset Overview](#5-dataset-overview)
6. [Technology Stack](#6-technology-stack)
7. [Solution Architecture](#7-solution-architecture)
8. [Repository Structure](#8-repository-structure)
9. [Data Engineering Pipeline](#9-data-engineering-pipeline)
10. [Database Design](#10-database-design)
11. [SQL Analytics Layer](#11-sql-analytics-layer)
12. [Power BI Dashboard](#12-power-bi-dashboard)
13. [Dashboard KPIs](#13-dashboard-kpis)
14. [Dashboard Visuals](#14-dashboard-visuals)
15. [Key Business Insights](#15-key-business-insights)
16. [Business Recommendations](#16-business-recommendations)
17. [Skills Demonstrated](#17-skills-demonstrated)
18. [Installation Guide](#18-installation-guide)
19. [Future Enhancements](#19-future-enhancements)
20. [Resume Highlights](#20-resume-highlights)
21. [Interview Talking Points](#21-interview-talking-points)
22. [License](#22-license)
23. [Author](#23-author)

---

## 1. Project Overview

This project builds a complete credit risk analytics platform on top of publicly available Lending Club loan data. It covers the full analytics lifecycle: raw data ingestion, a Python-based ETL pipeline with financial feature engineering, a MySQL data warehouse, twelve SQL analytical views optimized for BI consumption, and a Power BI executive dashboard that surfaces risk concentration, charge-off drivers, and recovery performance.

The goal is to answer a single operational question that any credit risk team faces daily: *where in the portfolio is money being lost, why, and what can be done about it?*

**Intended audience:** Credit Risk Analysts, Portfolio Managers, Chief Risk Officers, and Data Engineers building similar BI solutions for financial institutions.

---

## 2. Business Problem

When a borrower stops repaying a loan and the institution writes off the outstanding balance, that is a charge-off. At the portfolio level, charge-offs erode net interest margin and can threaten capital adequacy ratios if not caught early enough.

The core operational challenges this project addresses:

- **No unified view:** Risk managers typically pull data from multiple disconnected sources. There is no single dashboard showing charge-off rates, geographic concentration, and recovery performance simultaneously.
- **Late detection:** Without segmented analysis, high-risk borrower profiles (e.g., subprime FICO bands or specific loan purposes) are only identified *after* losses have accumulated.
- **Recovery blind spots:** Institutions often lack visibility into how much of their charged-off exposure is actually being recovered through collections, making it impossible to benchmark collections effectiveness.

---

## 3. Project Objectives

1. Build a reproducible Python ETL pipeline that transforms raw Lending Club data into a clean, analysis-ready dataset.
2. Engineer domain-specific financial features (FICO bands, DTI bands, performance categories, default flags) that are standard in credit risk analysis.
3. Load the processed data into a MySQL data warehouse with proper schema design and indexing.
4. Create twelve purpose-built SQL analytical views that push heavy aggregation logic down to the database layer — keeping the BI tool lightweight.
5. Deliver a Power BI executive dashboard with interactive slicers, geographic risk maps, and grade-level charge-off analysis.

---

## 4. Project Highlights

| Area | Detail |
|---|---|
| **Pipeline** | End-to-end: raw CSV → Python ETL → MySQL → Power BI |
| **Data Volume** | 10,000 loan records, 56 analytical columns |
| **Feature Engineering** | 14 derived features including FICO bands, DTI bands, and performance flags |
| **SQL Views** | 12 views covering risk by grade, FICO, DTI, term, purpose, state, employment, home ownership, verification, recovery, loss concentration, and portfolio KPIs |
| **Dashboard** | Single `.pbix` file with card KPIs, bar charts, map visuals, and cross-filtering slicers |
| **Portfolio Value** | $151M total funded exposure analyzed |
| **Charge-Off Rate** | 19.24% resolved charge-off rate — primary KPI driving the analysis |

---

## 5. Dataset Overview

**Source:** [Lending Club Loan Data](https://www.kaggle.com/datasets/wordsforthewise/lending-club) (2007–2018), publicly available on Kaggle.

| Property | Value |
|---|---|
| Records | 10,000 (analytical sample) |
| Raw columns | 151 |
| Analytical columns retained | 41 |
| Engineered features added | 15 |
| Final dataset columns | 56 |
| Date range | December 2015 (sample) |

**Key source features:** `loan_amnt`, `int_rate`, `grade`, `sub_grade`, `dti`, `annual_inc`, `loan_status`, `fico_range_low`, `fico_range_high`, `purpose`, `addr_state`, `term`

**Engineered features:** `fico_score`, `fico_band`, `dti_band`, `dti_outlier_flag`, `term_months`, `emp_length_years`, `performance_category`, `default_flag`, `resolved_flag`, `delinquent_flag`, `issue_date`, `issue_year`, `issue_month`, `issue_quarter`, `last_payment_date`

> The full data dictionary is available at [`docs/data_dictionary.csv`](docs/data_dictionary.csv).

> **Note:** The raw data file (`accepted_2007_to_2018Q4.csv`, ~1.6 GB) is excluded from this repository via `.gitignore`. Download it from the Kaggle link above and place it in `Data/raw/` before running the notebooks.

---

## 6. Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| Python | 3.9+ | ETL pipeline and feature engineering |
| Pandas | 2.2.x | Data manipulation and cleaning |
| NumPy | 2.x | Numerical operations |
| Matplotlib | 3.x | EDA visualizations inside notebooks |
| MySQL | 8.0+ | Relational data warehouse |
| Power BI Desktop | Latest | Interactive executive dashboard |
| Jupyter Notebook | 7.x | Exploratory analysis and pipeline prototyping |

**Why these choices:**
- **Python + Pandas** over a notebook-native ETL because it produces clean, version-controlled, reproducible scripts.
- **MySQL** over SQLite because the project targets a production-representative environment where SQL views are a first-class citizen and connection pooling matters.
- **SQL views for aggregation** rather than Power BI calculated columns because pushing computation to the database layer is faster, more maintainable, and separates data preparation from presentation.
- **Power BI** over Tableau or Looker because it integrates natively with MySQL and is the most widely deployed enterprise BI tool in financial services.

---

## 7. Solution Architecture

```mermaid
flowchart TD
    classDef sourceData fill:#EAEAEA,stroke:#707070,stroke-width:2px,color:#333333;
    classDef pythonProc fill:#306998,stroke:#FFD43B,stroke-width:2px,color:#FFFFFF;
    classDef mysqlDb fill:#00758F,stroke:#F29111,stroke-width:2px,color:#FFFFFF;
    classDef powerBi fill:#F2C811,stroke:#333333,stroke-width:2px,color:#333333;
    classDef businessInsights fill:#107C41,stroke:#000000,stroke-width:2px,color:#FFFFFF;

    subgraph "Data Source"
        A[(Raw Lending Club Dataset)]:::sourceData
    end

    subgraph "Python ETL Pipeline"
        B[Data Cleaning & Imputation]:::pythonProc
        C[Feature Engineering]:::pythonProc
        A -->|CSV / Raw Data| B --> C
    end

    subgraph "MySQL Data Warehouse"
        D[(loan_portfolio table)]:::mysqlDb
        E[12 Analytical SQL Views]:::mysqlDb
        C -->|LOAD DATA INFILE| D --> E
    end

    subgraph "Business Intelligence"
        F[Power BI Dashboard]:::powerBi
        G((Executive Insights)):::businessInsights
        E -->|DirectQuery / Import| F --> G
    end
```

**Stage-by-stage explanation:**

| Stage | What happens |
|---|---|
| **Raw Dataset** | 1.6 GB CSV with 151 columns and messy data quality |
| **Data Cleaning** | Drop high-null columns, impute `revol_util`, standardize `emp_length`, deduplicate |
| **Feature Engineering** | Derive `fico_score`, `fico_band`, `dti_band`, `performance_category`, `default_flag`, date components |
| **MySQL Warehouse** | Single fact table `loan_portfolio` with 56 columns, 4 indexes, ACID-compliant |
| **SQL Views** | 12 pre-aggregated views eliminating BI-layer computation overhead |
| **Power BI** | Connects to views; renders KPIs, charts, maps, and slicers |
| **Insights** | Actionable credit risk findings delivered to risk managers |

---

## 8. Repository Structure

```text
Banking-Credit-Risk-Analytics/
│
├── Data/                           # Data directory (large files excluded via .gitignore)
│   ├── raw/                        # Place downloaded source CSV here (not tracked in git)
│   ├── processed/                  # Generated by Notebook 02 (not tracked in git)
│   └── analytics/                  # Generated CSV exports from Notebook 03 (not tracked)
│
├── Notebooks/                      # Jupyter notebooks — run in numbered order
│   ├── 01_data_understanding.ipynb # EDA: data shape, quality assessment, missing values
│   ├── 02_data_cleaning.ipynb      # ETL: cleaning, imputation, feature engineering, export
│   └── 03_risk_analysis.ipynb      # Analysis: KPIs, grade risk, FICO risk, loss analysis
│
├── sql/                            # SQL scripts — execute in numbered order
│   ├── 01_create_schema.sql        # Creates database and loan_portfolio table with indexes
│   ├── 02_load_data.sql            # Loads processed CSV into MySQL (update path first)
│   ├── 03_validation.sql           # 15 post-load validation checks
│   ├── 04_portfolio_kpis.sql       # 18 standalone KPI queries
│   ├── 05_credit_risk_analysis.sql # 10 risk breakdown queries by segment
│   ├── 06_loss_recovery.sql        # 9 loss and recovery analysis queries
│   └── 07_analytical_views.sql     # Creates all 12 analytical views for Power BI
│
├── powerbi/                        # Power BI assets
│   ├── Executive Overview.pbix     # Interactive dashboard (open in Power BI Desktop)
│   └── Executive Overview.pdf      # Static PDF export for quick reference
│
├── docs/                           # Project documentation
│   ├── architecture.md             # Mermaid architecture diagram
│   ├── schema_diagram.md           # ER diagram: fact table + 12 views
│   ├── business_insights_report.md # Detailed business findings report
│   └── data_dictionary.csv         # Descriptions for all 56 columns
│
├── .gitignore                      # Excludes .venv, raw data, IDE artifacts
├── requirements.txt                # Python dependencies with pinned versions
├── LICENSE                         # MIT License
└── README.md                       # This file
```

---

## 9. Data Engineering Pipeline

### Step 1 — Data Ingestion (`01_data_understanding.ipynb`)
Load the first 10,000 rows of the raw CSV using `pandas.read_csv(nrows=10000)`. Profile the dataset: 151 columns, 0 duplicate loan IDs, 43 columns with >50% missing values.

### Step 2 — Column Selection & Deduplication (`02_data_cleaning.ipynb`)
Subset to 41 analytically relevant columns. Validate required columns exist before subsetting. Confirm 0 complete duplicate rows and 0 duplicate IDs.

### Step 3 — Missing Value Treatment
| Column | Strategy | Rationale |
|---|---|---|
| `emp_length` | Fill with `'Unknown'` | Preserves the record; downstream bucketing handles it |
| `revol_util` | Median imputation (~50.8) | 5 nulls, low count, median preserves distribution |
| `last_pymnt_d` | Retain as NULL | 7 records with no payment history; converting to a date would be incorrect |

### Step 4 — Feature Engineering
```python
# FICO score and band
loans['fico_score'] = (loans['fico_range_low'] + loans['fico_range_high']) / 2
loans['fico_band'] = pd.cut(fico_score, bins=[0, 580, 670, 740, 800, 850],
                             labels=['Poor', 'Fair', 'Good', 'Very Good', 'Exceptional'])

# DTI band
loans['dti_band'] = pd.cut(dti, bins=[-inf, 10, 20, 30, 40, inf],
                            labels=['0-10', '10-20', '20-30', '30-40', '40+'])

# Loan term as integer
loans['term_months'] = loans['term'].str.extract(r'(\d+)').astype('Int64')

# Performance category and default flag
loans['performance_category'] = loans['loan_status'].map({
    'Fully Paid': 'Paid', 'Current': 'Performing',
    'In Grace Period': 'Early Delinquency', 'Late (16-30 days)': 'Early Delinquency',
    'Late (31-120 days)': 'Serious Delinquency', 'Charged Off': 'Charged Off'
})
loans['default_flag'] = loans['performance_category'].map({'Paid': 0.0, 'Charged Off': 1.0})
```

### Step 5 — Export
Save the cleaned 56-column dataset to `Data/processed/loan_portfolio_clean_sample.csv`.

### Step 6 — Database Load
Execute `sql/01_create_schema.sql` then `sql/02_load_data.sql` (after updating the file path). The `NULLIF()` technique in the `SET` clause gracefully handles empty strings from the CSV without requiring pre-processing.

### Step 7 — SQL Views
Execute `sql/07_analytical_views.sql` to create all 12 analytical views. Power BI then connects directly to these views.

---

## 10. Database Design

**Database:** `credit_risk_analytics`  
**Fact table:** `loan_portfolio`

The schema is intentionally denormalized — a single wide fact table rather than a normalized star schema. The reasoning: with 10,000 records and read-heavy analytical workloads, join overhead from a normalized design would add complexity without meaningful performance benefit.

**Financial columns** use `DECIMAL(15,4)` for payment amounts and `DECIMAL(12,2)` for loan amounts, ensuring no floating-point rounding errors on financial aggregations.

**Indexes created at build time:**

```sql
CREATE INDEX idx_issue_date  ON loan_portfolio(issue_date);
CREATE INDEX idx_loan_status ON loan_portfolio(loan_status);
CREATE INDEX idx_grade       ON loan_portfolio(grade);
CREATE INDEX idx_addr_state  ON loan_portfolio(addr_state);
```

These four indexes target the columns most frequently used in `WHERE`, `GROUP BY`, and `ORDER BY` clauses across the analytical views.

---

## 11. SQL Analytics Layer

All 12 views are defined in [`sql/07_analytical_views.sql`](sql/07_analytical_views.sql). Each view uses `NULLIF()` in division operations to prevent division-by-zero errors.

| View | Groups By | Key Metric | Business Question |
|---|---|---|---|
| `vw_portfolio_kpis` | Whole portfolio | 18 top-level KPIs | What is the overall health of the portfolio? |
| `vw_grade_risk` | Credit grade (A–G) | `resolved_charge_off_rate` | Which risk tiers are producing the most defaults? |
| `vw_fico_risk` | FICO band | `resolved_charge_off_rate` | Does credit score reliably predict default? |
| `vw_dti_risk` | DTI band | `resolved_charge_off_rate` | Does debt load predict default? |
| `vw_term_risk` | Loan term | `resolved_charge_off_rate` | Are 60-month loans riskier than 36-month loans? |
| `vw_purpose_risk` | Loan purpose | `resolved_charge_off_rate` | Which loan purposes carry the highest default risk? |
| `vw_state_risk` | US state | `resolved_charge_off_rate` | Where is geographic concentration risk highest? |
| `vw_home_ownership_risk` | Home ownership status | `resolved_charge_off_rate` | Do renters default more than homeowners? |
| `vw_verification_risk` | Verification status | `resolved_charge_off_rate` | Does income verification actually reduce default rates? |
| `vw_employment_risk` | Employment length | `resolved_charge_off_rate` | Does longer employment tenure predict lower default rates? |
| `vw_recovery_summary` | Charged-off loans only | `recovery_rate_pct` | How much of the charged-off exposure is recovered? |
| `vw_loss_concentration` | Grade × Purpose | `estimated_loss` | Which cross-segment combinations drive the most financial loss? |

**Note on statistical filtering:** `vw_purpose_risk` and `vw_state_risk` include `HAVING COUNT(*) >= 50` to exclude segments with too few records for a statistically reliable charge-off rate.

---

## 12. Power BI Dashboard

**File:** [`powerbi/Executive Overview.pbix`](powerbi/Executive%20Overview.pbix)  
**PDF export:** [`powerbi/Executive Overview.pdf`](powerbi/Executive%20Overview.pdf)

The dashboard connects to the MySQL analytical views and is structured around the question a credit officer asks each morning: *how is the portfolio performing, and where are the risks?*

**Layout:**
- **Top row:** Six KPI cards — Total Loans, Portfolio Value, Avg Interest Rate, Avg FICO, Charge-Off Rate, Charged-Off Exposure.
- **Middle section:** Charge-off rate by credit grade (bar chart), risk by FICO band (matrix), geographic risk (filled map).
- **Bottom section:** Recovery vs. exposure breakdown, loss concentration by grade and purpose.
- **Slicer panel:** Filter by `issue_year`, `grade`, and `loan_status` — changes cascade across all visuals.

---

## 13. Dashboard KPIs

| KPI | Value | Business Significance |
|---|---|---|
| Total Loans | 10,000 | Overall portfolio volume |
| Portfolio Value | $151.04M | Total funded exposure |
| Charge-Off Rate | 19.24% | Percentage of resolved loans that defaulted — the headline risk metric |
| Average Interest Rate | 12.30% | Portfolio yield; must exceed charge-off losses to remain profitable |
| Average FICO Score | 697.9 | Borrower credit quality benchmark |
| Charged-Off Exposure | $27.13M | Original principal amount written off |
| Total Recoveries | $2.32M | Post-charge-off collections — benchmarks collection effectiveness |

---

## 14. Dashboard Visuals

**Charge-Off Rate by Credit Grade (Bar Chart)**
Grade A sits at ~4.9%; Grade G exceeds 55.9%. The clean monotonic increase from A to G validates that the internal grading system is an accurate predictor of actual default behavior.

**Risk by FICO Band (Matrix Table)**
The "Fair" FICO band (580–669) carries a 26.8% charge-off rate against 12.3% for the "Good" band — a 14.5 percentage point gap that directly justifies tighter underwriting at lower FICO thresholds.

**Geographic Risk Distribution (Filled Map)**
States such as OK, LA, AR, and MS show above-average charge-off concentrations, flagging them as candidates for stricter DTI caps or lower origination limits.

**Loss by Loan Purpose (Bar / Tree Map)**
Small business loans carry the highest charge-off rate among all purposes, despite representing a smaller share of loan volume. Debt consolidation and credit card loans are the largest contributors to *absolute* loss in dollar terms due to volume.

**Recovery vs. Exposure (Donut / Stacked Bar)**
Charged-off loans represent $27.13M in original exposure. Total recoveries of $2.32M represent an 8.6% recovery rate, meaning roughly 91 cents of every dollar charged off is permanently lost.

**Loss Concentration Matrix (Grade × Purpose)**
The `vw_loss_concentration` view powers a cross-dimensional view showing the exact intersections of grade and purpose that are driving the most absolute financial loss — enabling surgical underwriting policy changes.

---

## 15. Key Business Insights

All findings are derived directly from the 10,000-record analytical sample. These should be validated against the full multi-million-record dataset before operational use.

1. **The grading system works.** Charge-off rates increase monotonically from Grade A (4.9%) to Grade G (55.9%), confirming that the risk tiers accurately rank-order default likelihood. The model underlying the grades is functioning as designed.

2. **FICO below 670 is a significant risk threshold.** Borrowers in the Fair band (580–669) default at 26.8%, compared to 8.4% for Very Good (740–799). The 18-point spread between these two bands justifies treating sub-670 FICO as a material risk factor in underwriting.

3. **60-month loans underperform 36-month loans.** Longer-term loans exhibit higher charge-off rates, consistent with the intuition that longer exposure windows provide more opportunity for adverse borrower events (job loss, illness, economic downturns).

4. **Small business loans carry outsized default risk.** Despite representing a small share of loan count, the small business purpose shows the highest charge-off rate across purposes — likely reflecting the inherent business failure risk of small commercial enterprises being funded through personal lending products.

5. **Geographic concentration is uneven.** Several Southern and Plains states exhibit materially higher charge-off rates than coastal states, consistent with regional economic patterns. This warrants geographic risk differentiation in origination policy.

6. **Income verification does not predict lower default.** Counterintuitively, verified income loans in this sample do not exhibit meaningfully lower charge-off rates than unverified loans — a finding that warrants closer examination of the verification process itself.

7. **Recovery rate is low (8.6%).** For every dollar charged off, only 8.6 cents is recovered post-default. This underscores the importance of preventing defaults rather than relying on post-charge-off recovery as a loss mitigation strategy.

---

## 16. Business Recommendations

1. **Tighten FICO thresholds below 670.** Given the near 27% charge-off rate in the Fair band, require compensating factors (lower DTI, higher income, collateral) for any approval below 670. Consider a hard floor at 600.

2. **Reprice or restrict small business loans.** Raise interest rates on small business originations to compensate for the higher default rate, or cap the loan amount. If repricing pushes out demand, consider exiting the segment entirely.

3. **Implement geographic DTI overlays.** For applications originating from high-charge-off states (OK, LA, AR, MS), apply tighter DTI caps - for example, a maximum of 25% versus the standard 35%.

4. **Review income verification effectiveness.** If verified-income borrowers are defaulting at similar rates to unverified borrowers, the verification process is not adding value. Audit verification procedures for completeness and accuracy.

5. **Prefer 36-month originations where feasible.** Where borrower qualification is similar between a 36- and 60-month product, incentivize the shorter term through a modest rate reduction. Lower exposure duration reduces risk.

6. **Invest in collections for Grades B and C.** Grade C generates the highest *absolute* dollar loss ($8.2M in charged-off exposure). Even a modest improvement in the Grade C recovery rate would produce the greatest dollar return on collections investment.

---

## 17. Skills Demonstrated

**Data Engineering**
- Python ETL pipeline with `pandas` for large-scale data manipulation
- Memory-efficient column subsetting and type casting
- Imputation strategies aligned with domain knowledge (not blind fill-forward)

**Data Modeling**
- Relational schema design with financial-grade data types
- Index strategy for analytical query patterns
- Denormalized fact table design rationale

**SQL Engineering**
- 12 analytical views with consistent structure across risk dimensions
- `NULLIF()` for division-by-zero protection
- `HAVING` clauses for statistical significance filtering
- Portable median calculation using window functions (MySQL 8+)

**Business Intelligence**
- Power BI DirectQuery/Import connection to MySQL views
- KPI card design, geographic map visuals, cross-filtering slicers
- Dashboard layout driven by the user's decision-making workflow

**Domain Knowledge**
- Credit risk metrics: charge-off rate, recovery rate, loss concentration
- FICO score interpretation and band segmentation
- Debt-to-Income ratio as a lending risk factor

---

## 18. Installation Guide

### Prerequisites

- Python 3.9 or later
- MySQL Server 8.0 or later
- Power BI Desktop (free from Microsoft)

### Step 1 — Clone the repository

```bash
git clone https://github.com/imarnabds/Banking-Credit-Risk-Analytics.git
cd Banking-Credit-Risk-Analytics
```

### Step 2 — Set up the Python environment

```bash
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### Step 3 — Download the source data

Download `accepted_2007_to_2018Q4.csv` from [Kaggle](https://www.kaggle.com/datasets/wordsforthewise/lending-club) and place it in:

```
Data/raw/accepted_2007_to_2018Q4.csv
```

### Step 4 — Run the notebooks in order

Launch Jupyter and execute each notebook sequentially:

```bash
jupyter notebook
```

| Order | Notebook | Output |
|---|---|---|
| 1 | `01_data_understanding.ipynb` | EDA findings |
| 2 | `02_data_cleaning.ipynb` | `Data/processed/loan_portfolio_clean_sample.csv` |
| 3 | `03_risk_analysis.ipynb` | `Data/analytics/*.csv` |

### Step 5 — Set up MySQL

Log into MySQL and run the SQL scripts in order:

```bash
mysql -u your_username -p < sql/01_create_schema.sql
```

Before running `02_load_data.sql`, open the file and update the file path on line 8 to your local path:

```sql
LOAD DATA LOCAL INFILE '/your/local/path/to/Data/processed/loan_portfolio_clean_sample.csv'
```

Then execute:

```bash
mysql -u your_username -p < sql/02_load_data.sql
mysql -u your_username -p < sql/03_validation.sql  -- Optional: verify the load
mysql -u your_username -p < sql/07_analytical_views.sql
```

### Step 6 — Open the Power BI dashboard

1. Open `powerbi/Executive Overview.pbix` in Power BI Desktop.
2. Go to **Home → Transform Data → Data Source Settings**.
3. Update the MySQL server and database credentials to point to your local `credit_risk_analytics` database.
4. Click **Refresh**.

---

## 19. Future Enhancements

**Predictive Modeling**
Add a Logistic Regression or XGBoost classifier trained on `default_flag` to predict probability of default (PD) on new applications. Export model scores back into MySQL for dashboard visualization.

**Pipeline Orchestration**
Replace manual notebook execution with Apache Airflow DAGs. Schedule the ETL to run on a configurable cadence, with email alerting on pipeline failure.

**Cloud Migration**
Move MySQL to AWS RDS or Google Cloud SQL. Store raw data in S3 / GCS. Enables team access without local setup.

**Docker**
Containerize the Python environment with a `Dockerfile` and `docker-compose.yml` to eliminate environment setup entirely for contributors.

**CI/CD**
Add GitHub Actions workflows to: run `sqlfluff` on SQL files, run `nbconvert --execute` on notebooks, and validate the `requirements.txt` lockfile on every pull request.

**Real-time Dashboard**
Replace batch `LOAD DATA INFILE` with a streaming insert using Kafka or AWS Kinesis, enabling near-real-time portfolio monitoring.

---

## 20. Resume Highlights

**Banking Credit Risk & Loan Portfolio Analytics** | Python · MySQL · Power BI · SQL

- Built an end-to-end data engineering pipeline processing 10,000 Lending Club loan records across 56 analytical dimensions, identifying the key drivers behind a 19.2% resolved charge-off rate on $151M in funded exposure.
- Engineered 15 domain-specific financial features in Python including FICO bands, DTI risk bands, performance categories, and binary default flags — reducing raw data from 151 columns to a clean 56-column analytical dataset.
- Designed and deployed a MySQL data warehouse with 4 targeted indexes and 12 pre-aggregated SQL analytical views, pushing computation to the database layer and delivering sub-second query response times in Power BI.
- Delivered an interactive Power BI executive dashboard enabling credit risk managers to identify high-loss segments by grade, FICO band, geography, and loan purpose in a single interface.

---

## 21. Interview Talking Points

**On the architecture:**
"The key design decision was keeping aggregation in SQL rather than in Power BI DAX. I created twelve analytical views that pre-compute all the groupings and charge-off rates. Power BI just reads those views — it never touches the raw fact table. That pattern scales cleanly to millions of rows because the heavy work stays in the database."

**On feature engineering:**
"The most important features I engineered were `fico_band`, `dti_band`, and `performance_category`. Credit risk teams don't reason about raw FICO scores of 697 — they reason in tiers. Binning continuous variables into risk categories also made the SQL aggregations cleaner and the Power BI visuals more meaningful."

**On the SQL design:**
"Every view uses `NULLIF()` in its division operations. It sounds minor, but dividing by zero on a production database kills the query. I also added `HAVING COUNT(*) >= 50` on the purpose and state views to suppress segments with statistically unreliable sample sizes."

**On the business finding:**
"The most counterintuitive finding was that income verification status had almost no predictive power for defaults in this sample. Verified-income borrowers were defaulting at nearly the same rate as unverified ones. That's either a data quality problem in the verification process or it means verification isn't being done rigorously enough."

**On what I would do differently at scale:**
"At production scale I would replace the single wide fact table with a proper star schema — a loan fact table, a borrower dimension, a date dimension. I would also add dbt for SQL transformation testing and Airflow for pipeline scheduling. The current design is clean for a portfolio project but a normalized schema is the right call for a 50M+ row dataset."

---

## 22. License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

## 23. Author

**Arnab Das**  
Aspiring Data Analyst | SQL • Python • MySQL • Power BI

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/imarnabds)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/arnabdas05/)
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:ad.arnab03@gmail.com)

---

*If this project helped you, consider leaving a ⭐ on GitHub.*
