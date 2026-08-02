-- 1. Total Count
SELECT COUNT(*) AS total_count FROM loan_portfolio;
-- 2. Duplicate IDs
SELECT COUNT(*) AS dupes FROM (SELECT id FROM loan_portfolio GROUP BY id HAVING COUNT(*) > 1) t;
-- 3. NULL Primary Keys
SELECT COUNT(*) AS null_pks FROM loan_portfolio WHERE id IS NULL;
-- 4. Distinct loan_status
SELECT loan_status FROM loan_portfolio GROUP BY loan_status ORDER BY loan_status;
-- 5. Distinct grades
SELECT grade FROM loan_portfolio GROUP BY grade ORDER BY grade;
-- 6. Resolved loan count
SELECT COUNT(*) AS resolved_count FROM loan_portfolio WHERE resolved_flag = 1;
-- 7. Charged Off count
SELECT COUNT(*) AS charged_off_count FROM loan_portfolio WHERE loan_status = 'Charged Off';
-- 8. Fully Paid count
SELECT COUNT(*) AS fully_paid_count FROM loan_portfolio WHERE loan_status = 'Fully Paid';
-- 9. Average interest rate
SELECT ROUND(AVG(int_rate), 4) AS avg_int_rate FROM loan_portfolio;
-- 10. Average loan amount
SELECT ROUND(AVG(loan_amnt), 4) AS avg_loan_amnt FROM loan_portfolio;
-- 11. Average FICO score
SELECT ROUND(AVG(fico_score), 4) AS avg_fico_score FROM loan_portfolio;
-- 12. Min/Max issue date
SELECT MIN(issue_date) AS min_issue_date, MAX(issue_date) AS max_issue_date FROM loan_portfolio;
-- 13. Null counts for every column
SELECT 
  SUM(CASE WHEN id IS NULL THEN 1 ELSE 0 END) AS id_nulls,
  SUM(CASE WHEN loan_amnt IS NULL THEN 1 ELSE 0 END) AS loan_amnt_nulls,
  SUM(CASE WHEN funded_amnt IS NULL THEN 1 ELSE 0 END) AS funded_amnt_nulls,
  SUM(CASE WHEN term IS NULL THEN 1 ELSE 0 END) AS term_nulls,
  SUM(CASE WHEN term_months IS NULL THEN 1 ELSE 0 END) AS term_months_nulls,
  SUM(CASE WHEN int_rate IS NULL THEN 1 ELSE 0 END) AS int_rate_nulls,
  SUM(CASE WHEN installment IS NULL THEN 1 ELSE 0 END) AS installment_nulls,
  SUM(CASE WHEN purpose IS NULL THEN 1 ELSE 0 END) AS purpose_nulls,
  SUM(CASE WHEN title IS NULL THEN 1 ELSE 0 END) AS title_nulls,
  SUM(CASE WHEN emp_title IS NULL THEN 1 ELSE 0 END) AS emp_title_nulls,
  SUM(CASE WHEN emp_length IS NULL THEN 1 ELSE 0 END) AS emp_length_nulls,
  SUM(CASE WHEN emp_length_years IS NULL THEN 1 ELSE 0 END) AS emp_length_years_nulls,
  SUM(CASE WHEN home_ownership IS NULL THEN 1 ELSE 0 END) AS home_ownership_nulls,
  SUM(CASE WHEN annual_inc IS NULL THEN 1 ELSE 0 END) AS annual_inc_nulls,
  SUM(CASE WHEN zip_code IS NULL THEN 1 ELSE 0 END) AS zip_code_nulls,
  SUM(CASE WHEN addr_state IS NULL THEN 1 ELSE 0 END) AS addr_state_nulls,
  SUM(CASE WHEN verification_status IS NULL THEN 1 ELSE 0 END) AS verification_status_nulls,
  SUM(CASE WHEN dti IS NULL THEN 1 ELSE 0 END) AS dti_nulls,
  SUM(CASE WHEN dti_band IS NULL THEN 1 ELSE 0 END) AS dti_band_nulls,
  SUM(CASE WHEN dti_outlier_flag IS NULL THEN 1 ELSE 0 END) AS dti_outlier_flag_nulls,
  SUM(CASE WHEN fico_range_low IS NULL THEN 1 ELSE 0 END) AS fico_range_low_nulls,
  SUM(CASE WHEN fico_range_high IS NULL THEN 1 ELSE 0 END) AS fico_range_high_nulls,
  SUM(CASE WHEN fico_score IS NULL THEN 1 ELSE 0 END) AS fico_score_nulls,
  SUM(CASE WHEN fico_band IS NULL THEN 1 ELSE 0 END) AS fico_band_nulls,
  SUM(CASE WHEN earliest_cr_line IS NULL THEN 1 ELSE 0 END) AS earliest_cr_line_nulls,
  SUM(CASE WHEN open_acc IS NULL THEN 1 ELSE 0 END) AS open_acc_nulls,
  SUM(CASE WHEN total_acc IS NULL THEN 1 ELSE 0 END) AS total_acc_nulls,
  SUM(CASE WHEN revol_bal IS NULL THEN 1 ELSE 0 END) AS revol_bal_nulls,
  SUM(CASE WHEN revol_util IS NULL THEN 1 ELSE 0 END) AS revol_util_nulls,
  SUM(CASE WHEN inq_last_6mths IS NULL THEN 1 ELSE 0 END) AS inq_last_6mths_nulls,
  SUM(CASE WHEN delinq_2yrs IS NULL THEN 1 ELSE 0 END) AS delinq_2yrs_nulls,
  SUM(CASE WHEN mths_since_last_delinq IS NULL THEN 1 ELSE 0 END) AS mths_since_last_delinq_nulls,
  SUM(CASE WHEN pub_rec IS NULL THEN 1 ELSE 0 END) AS pub_rec_nulls,
  SUM(CASE WHEN loan_status IS NULL THEN 1 ELSE 0 END) AS loan_status_nulls,
  SUM(CASE WHEN performance_category IS NULL THEN 1 ELSE 0 END) AS performance_category_nulls,
  SUM(CASE WHEN default_flag IS NULL THEN 1 ELSE 0 END) AS default_flag_nulls,
  SUM(CASE WHEN resolved_flag IS NULL THEN 1 ELSE 0 END) AS resolved_flag_nulls,
  SUM(CASE WHEN delinquent_flag IS NULL THEN 1 ELSE 0 END) AS delinquent_flag_nulls,
  SUM(CASE WHEN issue_d IS NULL THEN 1 ELSE 0 END) AS issue_d_nulls,
  SUM(CASE WHEN issue_date IS NULL THEN 1 ELSE 0 END) AS issue_date_nulls,
  SUM(CASE WHEN issue_year IS NULL THEN 1 ELSE 0 END) AS issue_year_nulls,
  SUM(CASE WHEN issue_month IS NULL THEN 1 ELSE 0 END) AS issue_month_nulls,
  SUM(CASE WHEN issue_quarter IS NULL THEN 1 ELSE 0 END) AS issue_quarter_nulls,
  SUM(CASE WHEN last_pymnt_d IS NULL THEN 1 ELSE 0 END) AS last_pymnt_d_nulls,
  SUM(CASE WHEN last_payment_date IS NULL THEN 1 ELSE 0 END) AS last_payment_date_nulls,
  SUM(CASE WHEN total_pymnt IS NULL THEN 1 ELSE 0 END) AS total_pymnt_nulls,
  SUM(CASE WHEN total_pymnt_inv IS NULL THEN 1 ELSE 0 END) AS total_pymnt_inv_nulls,
  SUM(CASE WHEN total_rec_prncp IS NULL THEN 1 ELSE 0 END) AS total_rec_prncp_nulls,
  SUM(CASE WHEN total_rec_int IS NULL THEN 1 ELSE 0 END) AS total_rec_int_nulls,
  SUM(CASE WHEN total_rec_late_fee IS NULL THEN 1 ELSE 0 END) AS total_rec_late_fee_nulls,
  SUM(CASE WHEN recoveries IS NULL THEN 1 ELSE 0 END) AS recoveries_nulls,
  SUM(CASE WHEN collection_recovery_fee IS NULL THEN 1 ELSE 0 END) AS collection_recovery_fee_nulls,
  SUM(CASE WHEN out_prncp IS NULL THEN 1 ELSE 0 END) AS out_prncp_nulls,
  SUM(CASE WHEN out_prncp_inv IS NULL THEN 1 ELSE 0 END) AS out_prncp_inv_nulls,
  SUM(CASE WHEN grade IS NULL THEN 1 ELSE 0 END) AS grade_nulls,
  SUM(CASE WHEN sub_grade IS NULL THEN 1 ELSE 0 END) AS sub_grade_nulls
FROM loan_portfolio;
-- 14. Total recoveries
SELECT ROUND(SUM(recoveries), 4) AS total_recoveries FROM loan_portfolio;
-- 15. Total payments
SELECT ROUND(SUM(total_pymnt), 4) AS total_payments FROM loan_portfolio;