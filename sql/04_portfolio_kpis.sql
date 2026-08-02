USE credit_risk_analytics;
-- 1. Total Loans
SELECT COUNT(*) AS total_loans FROM loan_portfolio;
-- 2. Total Loan Amount
SELECT ROUND(SUM(loan_amnt), 2) AS total_loan_amount FROM loan_portfolio;
-- 3. Average Loan Amount
SELECT ROUND(AVG(loan_amnt), 2) AS avg_loan_amount FROM loan_portfolio;
-- 4. Average Interest Rate
SELECT ROUND(AVG(int_rate), 2) AS avg_int_rate FROM loan_portfolio;
-- 5. Average FICO Score
SELECT ROUND(AVG(fico_score), 2) AS avg_fico_score FROM loan_portfolio;
-- 6. Median Annual Income (using a MySQL 8 compatible approach)
SELECT ROUND(AVG(annual_inc), 2) AS median_annual_inc
FROM (
    SELECT annual_inc, 
           ROW_NUMBER() OVER (ORDER BY annual_inc) AS rn,
           COUNT(*) OVER () AS c
    FROM loan_portfolio
    WHERE annual_inc IS NOT NULL
) x
WHERE rn IN (FLOOR((c + 1) / 2), CEIL((c + 1) / 2));
-- 7. Fully Paid Loans
SELECT COUNT(*) AS fully_paid_loans FROM loan_portfolio WHERE loan_status = 'Fully Paid';
-- 8. Charged-Off Loans
SELECT COUNT(*) AS charged_off_loans FROM loan_portfolio WHERE loan_status = 'Charged Off';
-- 9. Active/Unresolved Loans
SELECT COUNT(*) AS active_loans FROM loan_portfolio WHERE resolved_flag = 0;
-- 10. Resolved Charge-Off Rate
SELECT ROUND(SUM(CASE WHEN loan_status = 'Charged Off' THEN 1 ELSE 0 END) / COUNT(*) * 100, 2) AS resolved_charge_off_rate 
FROM loan_portfolio WHERE resolved_flag = 1;
-- 11. Total Payments Received
SELECT ROUND(SUM(total_pymnt), 2) AS total_payments_received FROM loan_portfolio;
-- 12. Total Principal Received
SELECT ROUND(SUM(total_rec_prncp), 2) AS total_principal_received FROM loan_portfolio;
-- 13. Total Interest Received
SELECT ROUND(SUM(total_rec_int), 2) AS total_interest_received FROM loan_portfolio;
-- 14. Total Recoveries
SELECT ROUND(SUM(recoveries), 2) AS total_recoveries FROM loan_portfolio;
-- 15. Charged-Off Original Exposure
SELECT ROUND(SUM(funded_amnt), 2) AS charged_off_original_exposure FROM loan_portfolio WHERE loan_status = 'Charged Off';
-- 16. Recovery Rate on Original Charged-Off Exposure
SELECT ROUND(SUM(recoveries) / SUM(funded_amnt) * 100, 2) AS recovery_rate_on_charged_off FROM loan_portfolio WHERE loan_status = 'Charged Off';
-- 17. Estimated Unrecovered Principal
SELECT ROUND(SUM(funded_amnt - total_rec_prncp - recoveries), 2) AS estimated_unrecovered_principal 
FROM loan_portfolio WHERE loan_status = 'Charged Off';
-- 18. Estimated Unrecovered Principal Rate
SELECT ROUND(SUM(funded_amnt - total_rec_prncp - recoveries) / SUM(funded_amnt) * 100, 2) AS estimated_unrecovered_principal_rate 
FROM loan_portfolio WHERE loan_status = 'Charged Off';