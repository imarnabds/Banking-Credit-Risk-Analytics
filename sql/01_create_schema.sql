CREATE DATABASE IF NOT EXISTS credit_risk_analytics;

USE credit_risk_analytics;

CREATE TABLE loan_portfolio (
    id INT PRIMARY KEY,
    loan_amnt DECIMAL(12,2),
    funded_amnt DECIMAL(12,2),
    term VARCHAR(15),
    term_months INT,
    int_rate DECIMAL(6,2),
    installment DECIMAL(12,2),
    purpose VARCHAR(50),
    title VARCHAR(255),
    emp_title VARCHAR(255),
    emp_length VARCHAR(20),
    emp_length_years DECIMAL(4,1),
    home_ownership VARCHAR(20),
    annual_inc DECIMAL(12,2),
    zip_code VARCHAR(10),
    addr_state VARCHAR(5),
    verification_status VARCHAR(20),
    dti DECIMAL(8,2),
    dti_band VARCHAR(10),
    dti_outlier_flag BOOLEAN,
    fico_range_low DECIMAL(6,1),
    fico_range_high DECIMAL(6,1),
    fico_score DECIMAL(6,1),
    fico_band VARCHAR(15),
    earliest_cr_line VARCHAR(15),
    open_acc DECIMAL(6,1),
    total_acc DECIMAL(6,1),
    revol_bal DECIMAL(12,2),
    revol_util DECIMAL(6,2),
    inq_last_6mths DECIMAL(6,1),
    delinq_2yrs DECIMAL(6,1),
    mths_since_last_delinq DECIMAL(6,1),
    pub_rec DECIMAL(6,1),
    loan_status VARCHAR(30),
    performance_category VARCHAR(30),
    default_flag DECIMAL(3,1),
    resolved_flag BOOLEAN,
    delinquent_flag BOOLEAN,
    issue_d VARCHAR(15),
    issue_date DATE,
    issue_year INT,
    issue_month INT,
    issue_quarter INT,
    last_pymnt_d VARCHAR(15),
    last_payment_date DATE,
    total_pymnt DECIMAL(15,4),
    total_pymnt_inv DECIMAL(15,4),
    total_rec_prncp DECIMAL(15,4),
    total_rec_int DECIMAL(15,4),
    total_rec_late_fee DECIMAL(15,4),
    recoveries DECIMAL(15,4),
    collection_recovery_fee DECIMAL(15,4),
    out_prncp DECIMAL(15,4),
    out_prncp_inv DECIMAL(15,4),
    grade VARCHAR(2),
    sub_grade VARCHAR(3)
);

-- Indexes for Analytics Performance
CREATE INDEX idx_issue_date ON loan_portfolio(issue_date);
CREATE INDEX idx_loan_status ON loan_portfolio(loan_status);
CREATE INDEX idx_grade ON loan_portfolio(grade);
CREATE INDEX idx_addr_state ON loan_portfolio(addr_state);
