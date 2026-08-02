USE credit_risk_analytics;

-- =================================================================================
-- Section 1: Overall Portfolio Loss Summary
-- Focus ONLY on charged-off loans. Calculates high-level exposure, recovery, and net loss.
-- =================================================================================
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
-- Section 2: Recovery by Grade
-- Breaks down exposure, recovery, and loss metrics by credit grade.
-- =================================================================================
SELECT 
    grade,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(total_rec_prncp), 2) AS principal_recovered,
    ROUND(SUM(total_rec_int), 2) AS interest_recovered,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY grade
ORDER BY estimated_loss DESC;

-- =================================================================================
-- Section 3: Recovery by Loan Purpose
-- Analyzes loss by purpose, restricted to purposes with a meaningful sample size (>= 50).
-- =================================================================================
SELECT 
    purpose,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(total_rec_prncp), 2) AS principal_recovered,
    ROUND(SUM(total_rec_int), 2) AS interest_recovered,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY purpose
HAVING COUNT(*) >= 50
ORDER BY estimated_loss DESC;

-- =================================================================================
-- Section 4: Recovery by State
-- Identifies the top 10 states driving the highest estimated financial losses.
-- =================================================================================
SELECT 
    addr_state,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY addr_state
ORDER BY estimated_loss DESC
LIMIT 10;

-- =================================================================================
-- Section 5: Recovery by Loan Term
-- Compares 36-month vs 60-month loan loss and recovery metrics.
-- =================================================================================
SELECT 
    term,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(total_rec_prncp), 2) AS principal_recovered,
    ROUND(SUM(total_rec_int), 2) AS interest_recovered,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY term
ORDER BY estimated_loss DESC;

-- =================================================================================
-- Section 6: Recovery by FICO Band
-- Compares loss profiles across FICO brackets (Exceptional to Poor).
-- =================================================================================
SELECT 
    fico_band,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(total_rec_prncp), 2) AS principal_recovered,
    ROUND(SUM(total_rec_int), 2) AS interest_recovered,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY fico_band
ORDER BY estimated_loss DESC;

-- =================================================================================
-- Section 7: Recovery by DTI Band
-- Compares financial loss across Debt-To-Income brackets.
-- =================================================================================
SELECT 
    dti_band,
    COUNT(*) AS charged_off_loans,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(total_rec_prncp), 2) AS principal_recovered,
    ROUND(SUM(total_rec_int), 2) AS interest_recovered,
    ROUND(SUM(recoveries), 2) AS total_recoveries,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_rate_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_loss
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY dti_band
ORDER BY CAST(SUBSTRING_INDEX(dti_band, '-', 1) AS UNSIGNED) ASC;

-- =================================================================================
-- Section 8: Top Loss Concentrations
-- Finds the top 10 most toxic segments by combining Grade and Purpose.
-- =================================================================================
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
ORDER BY estimated_loss DESC
LIMIT 10;

-- =================================================================================
-- Section 9: Recovery Efficiency Ranking
-- Ranks credit grades strictly by their proportional net loss efficiency.
-- =================================================================================
SELECT 
    grade AS segment,
    ROUND(SUM(funded_amnt), 2) AS original_exposure,
    ROUND(SUM(recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS recovery_pct,
    ROUND(SUM(funded_amnt - total_rec_prncp - recoveries) / NULLIF(SUM(funded_amnt), 0) * 100, 2) AS estimated_loss_pct
FROM loan_portfolio
WHERE loan_status = 'Charged Off'
GROUP BY grade
ORDER BY estimated_loss_pct DESC;
