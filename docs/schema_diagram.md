# Database Schema & Analytical Views

This ER diagram shows the central `loan_portfolio` fact table and all twelve analytical views derived from it. Each view pre-aggregates data along a specific risk dimension and is consumed directly by the Power BI dashboard.

```mermaid
erDiagram
    %% Core Fact Table
    LOAN_PORTFOLIO {
        int id PK "Primary Key"
        decimal loan_amnt
        decimal funded_amnt
        varchar term
        decimal int_rate
        varchar purpose
        varchar grade
        varchar home_ownership
        decimal annual_inc
        varchar addr_state
        decimal dti
        varchar dti_band
        decimal fico_score
        varchar fico_band
        varchar loan_status
        decimal default_flag
        date issue_date
        decimal total_pymnt
        decimal recoveries
    }

    %% Risk Analytical Views
    VW_GRADE_RISK {
        varchar grade "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_FICO_RISK {
        varchar fico_band "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_DTI_RISK {
        varchar dti_band "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_TERM_RISK {
        varchar term "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_PURPOSE_RISK {
        varchar purpose "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_STATE_RISK {
        varchar addr_state "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_HOME_OWNERSHIP_RISK {
        varchar home_ownership "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_VERIFICATION_RISK {
        varchar verification_status "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_EMPLOYMENT_RISK {
        varchar emp_length "Group By"
        int total_loans
        int charged_off_loans
        decimal resolved_charge_off_rate
        decimal avg_loan_amount
        decimal avg_fico
    }

    VW_RECOVERY_SUMMARY {
        int charged_off_loans
        decimal original_exposure
        decimal total_recoveries
        decimal estimated_unrecovered_principal
        decimal recovery_rate_pct
        decimal estimated_net_loss_pct
    }

    VW_LOSS_CONCENTRATION {
        varchar grade "Group By"
        varchar purpose "Group By"
        int charged_off_loans
        decimal original_exposure
        decimal estimated_loss
    }

    VW_PORTFOLIO_KPIS {
        int total_loans
        decimal total_loan_amount
        decimal avg_int_rate
        decimal avg_fico_score
        decimal resolved_charge_off_rate
        decimal total_recoveries
    }

    %% Relationships (Views derived from base table)
    LOAN_PORTFOLIO ||--o{ VW_PORTFOLIO_KPIS : "Aggregated Portfolio KPIs"
    LOAN_PORTFOLIO ||--o{ VW_GRADE_RISK : "Aggregated by Grade"
    LOAN_PORTFOLIO ||--o{ VW_FICO_RISK : "Aggregated by FICO Band"
    LOAN_PORTFOLIO ||--o{ VW_DTI_RISK : "Aggregated by DTI Band"
    LOAN_PORTFOLIO ||--o{ VW_TERM_RISK : "Aggregated by Loan Term"
    LOAN_PORTFOLIO ||--o{ VW_PURPOSE_RISK : "Aggregated by Loan Purpose"
    LOAN_PORTFOLIO ||--o{ VW_STATE_RISK : "Aggregated by State"
    LOAN_PORTFOLIO ||--o{ VW_HOME_OWNERSHIP_RISK : "Aggregated by Home Ownership"
    LOAN_PORTFOLIO ||--o{ VW_VERIFICATION_RISK : "Aggregated by Verification Status"
    LOAN_PORTFOLIO ||--o{ VW_EMPLOYMENT_RISK : "Aggregated by Employment Length"
    LOAN_PORTFOLIO ||--o| VW_RECOVERY_SUMMARY : "Filtered to Charged Off"
    LOAN_PORTFOLIO ||--o{ VW_LOSS_CONCENTRATION : "Cross-Dim: Grade x Purpose"
```
