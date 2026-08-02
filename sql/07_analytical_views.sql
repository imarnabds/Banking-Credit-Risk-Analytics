USE credit_risk_analytics;

-- =================================================================================
-- 1. Portfolio KPIs View
-- Flattens all 18 top-level portfolio KPIs into a single row for dashboard ingestion.
-- =================================================================================
CREATE OR REPLACE VIEW vw_portfolio_kpis AS
SELECT 
    COUNT(*) AS total_loans,
    ROUND(SUM(loan_amnt), 2) AS total_loan_amount,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico_score,
    (SELECT ROUND(AVG(annual_inc), 2) FROM (
        SELECT annual_inc, ROW_NUMBER() OVER (ORDER BY annual_inc) AS rn, COUNT(*) OVER () AS c 
        FROM loan_portfolio WHERE annual_inc IS NOT NULL
    ) x WHERE rn IN (FLOOR((c + 1) / 2), CEIL((c + 1) / 2))) AS median_annual_inc,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN resolved_flag = 0 THEN 1 ELSE 0 END) AS active_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(SUM(total_pymnt), 2) AS total_payments_received,
    ROUND(SUM(total_rec_prncp), 2) AS total_principal_received,
    ROUND(SUM(total_rec_int), 2) AS total_interest_received,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN funded_amnt ELSE 0 END), 2) AS charged_off_original_exposure,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN recoveries ELSE 0 END) / NULLIF(SUM(CASE WHEN loan_status = 'Charged Off' THEN funded_amnt ELSE 0 END), 0) * 100, 2) AS recovery_rate_on_charged_off,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN funded_amnt - total_rec_prncp - recoveries ELSE 0 END), 2) AS estimated_unrecovered_principal,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN funded_amnt - total_rec_prncp - recoveries ELSE 0 END) / NULLIF(SUM(CASE WHEN loan_status = 'Charged Off' THEN funded_amnt ELSE 0 END), 0) * 100, 2) AS estimated_unrecovered_principal_rate
FROM loan_portfolio;

-- =================================================================================
-- 2. Grade Risk View
-- Analyzes risk, default rates, and averages grouped by credit grade.
-- =================================================================================
CREATE OR REPLACE VIEW vw_grade_risk AS
SELECT 
    grade,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
GROUP BY grade
ORDER BY grade ASC;

-- =================================================================================
-- 3. FICO Risk View
-- Analyzes risk metrics across discrete FICO score bands.
-- =================================================================================
CREATE OR REPLACE VIEW vw_fico_risk AS
SELECT 
    fico_band,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE fico_band IS NOT NULL
GROUP BY fico_band
ORDER BY MIN(fico_score) DESC;

-- =================================================================================
-- 4. DTI Risk View
-- Analyzes risk metrics across Debt-To-Income (DTI) brackets.
-- =================================================================================
CREATE OR REPLACE VIEW vw_dti_risk AS
SELECT 
    dti_band,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE dti_band IS NOT NULL
GROUP BY dti_band
ORDER BY CAST(SUBSTRING_INDEX(dti_band, '-', 1) AS UNSIGNED) ASC;

-- =================================================================================
-- 5. Term Risk View
-- Examines performance discrepancies between 36 and 60-month loan terms.
-- =================================================================================
CREATE OR REPLACE VIEW vw_term_risk AS
SELECT 
    term,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE term IS NOT NULL
GROUP BY term
ORDER BY term ASC;

-- =================================================================================
-- 6. Purpose Risk View
-- Maps default likelihood and averages to the stated loan purpose (>= 50 sample size).
-- =================================================================================
CREATE OR REPLACE VIEW vw_purpose_risk AS
SELECT 
    purpose,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE purpose IS NOT NULL
GROUP BY purpose
HAVING COUNT(*) >= 50
ORDER BY resolved_charge_off_rate DESC;

-- =================================================================================
-- 7. State Risk View
-- Maps geographical concentration risk by State (>= 50 sample size).
-- =================================================================================
CREATE OR REPLACE VIEW vw_state_risk AS
SELECT 
    addr_state,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE addr_state IS NOT NULL
GROUP BY addr_state
HAVING COUNT(*) >= 50
ORDER BY resolved_charge_off_rate DESC;

-- =================================================================================
-- 8. Home Ownership Risk View
-- Correlates asset-backing (Rent vs Own vs Mortgage) to default likelihood.
-- =================================================================================
CREATE OR REPLACE VIEW vw_home_ownership_risk AS
SELECT 
    home_ownership,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE home_ownership IS NOT NULL
GROUP BY home_ownership
ORDER BY resolved_charge_off_rate DESC;

-- =================================================================================
-- 9. Verification Risk View
-- Demonstrates the predictive power (or lack thereof) of income verification.
-- =================================================================================
CREATE OR REPLACE VIEW vw_verification_risk AS
SELECT 
    verification_status,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE verification_status IS NOT NULL
GROUP BY verification_status
ORDER BY resolved_charge_off_rate DESC;

-- =================================================================================
-- 10. Employment Risk View
-- Analyzes relationship between employment tenure and credit risk.
-- =================================================================================
CREATE OR REPLACE VIEW vw_employment_risk AS
SELECT 
    emp_length,
    COUNT(*) AS total_loans,
    SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) AS charged_off_loans,
    SUM(CASE WHEN loan_status = 'Fully Paid' THEN 1 ELSE 0 END) AS fully_paid_loans,
    ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN resolved_flag = 1 THEN 1 ELSE 0 END), 0) * 100, 2) AS resolved_charge_off_rate,
    ROUND(AVG(loan_amnt), 2) AS avg_loan_amount,
    ROUND(AVG(int_rate), 2) AS avg_int_rate,
    ROUND(AVG(fico_score), 2) AS avg_fico
FROM loan_portfolio
WHERE emp_length IS NOT NULL
GROUP BY emp_length
ORDER BY resolved_charge_off_rate DESC;

-- =================================================================================
-- 11. Recovery Summary View
-- Analyzes the overall financial losses, exposures, and recovery rates of defaults.
-- =================================================================================
CREATE OR REPLACE VIEW vw_recovery_summary AS
SELECT 
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(total_rec_prncp), 2) AS principal_recovered,
    ROUND(SUM(total_rec_int), 2) AS interest_recovered,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(collection_recovery_fee), 2) AS collection_recovery_fees,
    ROUND(SUM(out_prncp), 2) AS outstanding_principal,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_unrecovered_principal,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS estimated_net_loss_pct
FROM loan_portfolio
WHERE loan_status = 'Charged Off';

-- =================================================================================
-- 12. Loss Concentration View
-- Maps the most toxic cross-sections of the portfolio (Grade x Purpose).
-- =================================================================================
CREATE OR REPLACE VIEW vw_loss_concentration AS
SELECT 
    grade,
    purpose,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY grade, purpose
ORDER BY estimated_loss DESC;
