USE credit_risk_analytics;

-- =================================================================================
-- 1. Grade Risk Analysis
-- Business Relevance: Evaluates default rates and interest premiums across assigned credit grades.
-- =================================================================================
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
-- 2. FICO Band Analysis
-- Business Relevance: Assesses risk distribution across standardized FICO credit score brackets.
-- =================================================================================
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
-- 3. DTI Band Analysis
-- Business Relevance: Shows how borrower debt-to-income ratios correlate with default likelihood.
-- =================================================================================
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
-- 4. Loan Term Analysis
-- Business Relevance: Compares 36-month vs 60-month loan performance and risk accumulation.
-- =================================================================================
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
-- 5. Purpose Analysis (Top 5 High-Risk)
-- Business Relevance: Highlights the top 5 loan purposes that historically suffer the highest charge-off rates.
-- =================================================================================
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
HAVING COUNT(*) > 50  -- Ensure statistical relevance
ORDER BY resolved_charge_off_rate DESC
LIMIT 5;


-- =================================================================================
-- 6. State Analysis (Top 5 High-Risk)
-- Business Relevance: Highlights geographic concentration risk by identifying states with highest default rates.
-- =================================================================================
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
HAVING COUNT(*) > 50  -- Ensure statistical relevance
ORDER BY resolved_charge_off_rate DESC
LIMIT 5;


-- =================================================================================
-- 7. Home Ownership Analysis
-- Business Relevance: Correlates borrower asset stability (owning vs renting) with default behavior.
-- =================================================================================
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
-- 8. Verification Status Analysis
-- Business Relevance: Validates whether verifying borrower income actually decreases credit risk.
-- =================================================================================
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
-- 9. Employment Length Analysis
-- Business Relevance: Examines if longer employment tenure translates to better loan repayment.
-- =================================================================================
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
-- 10. Recovery Analysis by Grade
-- Business Relevance: Evaluates the effectiveness of collections efforts on defaulted loans across risk tiers.
-- =================================================================================
SELECT 
    grade,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY grade
ORDER BY grade ASC;
