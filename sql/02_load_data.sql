-- =============================================================================
-- IMPORTANT: Update the file path below to match your local environment.
-- Use forward slashes on all platforms (Windows included).
-- Example: 'C:/Users/yourname/projects/Banking-Credit-Risk-Analytics/Data/processed/loan_portfolio_clean_sample.csv'
-- =============================================================================

SET GLOBAL local_infile = 1;
USE credit_risk_analytics;
LOAD DATA LOCAL INFILE '/path/to/your/Data/processed/loan_portfolio_clean_sample.csv'
INTO TABLE loan_portfolio
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\r\n'
IGNORE 1 ROWS
(@v_id, @v_loan_amnt, @v_funded_amnt, @v_term, @v_term_months, @v_int_rate, @v_installment, @v_purpose, @v_title, @v_emp_title, @v_emp_length, @v_emp_length_years, @v_home_ownership, @v_annual_inc, @v_zip_code, @v_addr_state, @v_verification_status, @v_dti, @v_dti_band, @v_dti_outlier_flag, @v_fico_range_low, @v_fico_range_high, @v_fico_score, @v_fico_band, @v_earliest_cr_line, @v_open_acc, @v_total_acc, @v_revol_bal, @v_revol_util, @v_inq_last_6mths, @v_delinq_2yrs, @v_mths_since_last_delinq, @v_pub_rec, @v_loan_status, @v_performance_category, @v_default_flag, @v_resolved_flag, @v_delinquent_flag, @v_issue_d, @v_issue_date, @v_issue_year, @v_issue_month, @v_issue_quarter, @v_last_pymnt_d, @v_last_payment_date, @v_total_pymnt, @v_total_pymnt_inv, @v_total_rec_prncp, @v_total_rec_int, @v_total_rec_late_fee, @v_recoveries, @v_collection_recovery_fee, @v_out_prncp, @v_out_prncp_inv, @v_grade, @v_sub_grade)
SET id = NULLIF(@v_id, ''),
    loan_amnt = NULLIF(@v_loan_amnt, ''),
    funded_amnt = NULLIF(@v_funded_amnt, ''),
    term = NULLIF(@v_term, ''),
    term_months = NULLIF(@v_term_months, ''),
    int_rate = NULLIF(@v_int_rate, ''),
    installment = NULLIF(@v_installment, ''),
    purpose = NULLIF(@v_purpose, ''),
    title = NULLIF(@v_title, ''),
    emp_title = NULLIF(@v_emp_title, ''),
    emp_length = NULLIF(@v_emp_length, ''),
    emp_length_years = NULLIF(@v_emp_length_years, ''),
    home_ownership = NULLIF(@v_home_ownership, ''),
    annual_inc = NULLIF(@v_annual_inc, ''),
    zip_code = NULLIF(@v_zip_code, ''),
    addr_state = NULLIF(@v_addr_state, ''),
    verification_status = NULLIF(@v_verification_status, ''),
    dti = NULLIF(@v_dti, ''),
    dti_band = NULLIF(@v_dti_band, ''),
    dti_outlier_flag = NULLIF(@v_dti_outlier_flag, ''),
    fico_range_low = NULLIF(@v_fico_range_low, ''),
    fico_range_high = NULLIF(@v_fico_range_high, ''),
    fico_score = NULLIF(@v_fico_score, ''),
    fico_band = NULLIF(@v_fico_band, ''),
    earliest_cr_line = NULLIF(@v_earliest_cr_line, ''),
    open_acc = NULLIF(@v_open_acc, ''),
    total_acc = NULLIF(@v_total_acc, ''),
    revol_bal = NULLIF(@v_revol_bal, ''),
    revol_util = NULLIF(@v_revol_util, ''),
    inq_last_6mths = NULLIF(@v_inq_last_6mths, ''),
    delinq_2yrs = NULLIF(@v_delinq_2yrs, ''),
    mths_since_last_delinq = NULLIF(@v_mths_since_last_delinq, ''),
    pub_rec = NULLIF(@v_pub_rec, ''),
    loan_status = NULLIF(@v_loan_status, ''),
    performance_category = NULLIF(@v_performance_category, ''),
    default_flag = NULLIF(@v_default_flag, ''),
    resolved_flag = NULLIF(@v_resolved_flag, ''),
    delinquent_flag = NULLIF(@v_delinquent_flag, ''),
    issue_d = NULLIF(@v_issue_d, ''),
    issue_date = NULLIF(@v_issue_date, ''),
    issue_year = NULLIF(@v_issue_year, ''),
    issue_month = NULLIF(@v_issue_month, ''),
    issue_quarter = NULLIF(@v_issue_quarter, ''),
    last_pymnt_d = NULLIF(@v_last_pymnt_d, ''),
    last_payment_date = NULLIF(@v_last_payment_date, ''),
    total_pymnt = NULLIF(@v_total_pymnt, ''),
    total_pymnt_inv = NULLIF(@v_total_pymnt_inv, ''),
    total_rec_prncp = NULLIF(@v_total_rec_prncp, ''),
    total_rec_int = NULLIF(@v_total_rec_int, ''),
    total_rec_late_fee = NULLIF(@v_total_rec_late_fee, ''),
    recoveries = NULLIF(@v_recoveries, ''),
    collection_recovery_fee = NULLIF(@v_collection_recovery_fee, ''),
    out_prncp = NULLIF(@v_out_prncp, ''),
    out_prncp_inv = NULLIF(@v_out_prncp_inv, ''),
    grade = NULLIF(@v_grade, ''),
    sub_grade = NULLIF(@v_sub_grade, '');