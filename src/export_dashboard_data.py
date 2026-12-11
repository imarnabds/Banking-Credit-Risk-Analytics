"""
Export PII-scrubbed, dictionary-encoded loan-level data shards and SQL-reconciled
baseline validation fixtures for the Credit Risk Intelligence web dashboard.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
import pandas as pd


ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "Data" / "processed" / "loan_portfolio_clean_sample.csv"
OUT_DATA_DIR = ROOT / "web" / "public" / "data"
OUT_TEST_PATH = ROOT / "tests" / "baseline_expected.json"

SHARD_SIZE = 2500

# Categorical columns dictionary-encoded to keep payload compact and fast.
CAT_COLS = [
    "grade",
    "sub_grade",
    "purpose",
    "home_ownership",
    "verification_status",
    "emp_length",
    "addr_state",
    "dti_band",
    "fico_band",
    "loan_status",
    "performance_category",
    "issue_date",
    "last_payment_date",
]

# Numeric columns preserved with full analytical precision (excludes PII like emp_title/zip_code).
NUM_COLS = [
    "id",
    "loan_amnt",
    "funded_amnt",
    "term_months",
    "int_rate",
    "installment",
    "annual_inc",
    "dti",
    "dti_outlier_flag",
    "fico_score",
    "emp_length_years",
    "open_acc",
    "total_acc",
    "revol_bal",
    "revol_util",
    "inq_last_6mths",
    "delinq_2yrs",
    "pub_rec",
    "resolved_flag",
    "delinquent_flag",
    "issue_year",
    "total_pymnt",
    "total_rec_prncp",
    "total_rec_int",
    "total_rec_late_fee",
    "recoveries",
    "collection_recovery_fee",
    "out_prncp",
]

INT_COLS = {
    "id",
    "term_months",
    "dti_outlier_flag",
    "open_acc",
    "total_acc",
    "inq_last_6mths",
    "delinq_2yrs",
    "pub_rec",
    "resolved_flag",
    "delinquent_flag",
    "issue_year",
}


def compute_summary(sub: pd.DataFrame) -> dict:
    """Compute portfolio KPIs strictly matching sql/07_analytical_views.sql definitions."""
    n = int(len(sub))
    if n == 0:
        return {
            "total_loans": 0,
            "total_loan_amount": 0.0,
            "total_funded_exposure": 0.0,
            "avg_loan_amount": 0.0,
            "avg_int_rate": 0.0,
            "avg_fico_score": 0.0,
            "median_annual_inc": 0.0,
            "fully_paid_loans": 0,
            "charged_off_loans": 0,
            "resolved_loans": 0,
            "active_loans": 0,
            "delinquent_active_loans": 0,
            "resolved_charge_off_rate": 0.0,
            "active_delinquency_rate": 0.0,
            "total_payments_received": 0.0,
            "total_principal_received": 0.0,
            "total_interest_received": 0.0,
            "total_recoveries": 0.0,
            "charged_off_exposure": 0.0,
            "co_principal_recovered": 0.0,
            "co_interest_recovered": 0.0,
            "co_recoveries": 0.0,
            "recovery_rate_pct": 0.0,
            "estimated_unrecovered_principal": 0.0,
            "estimated_net_loss_pct": 0.0,
        }

    co = sub[sub["loan_status"] == "Charged Off"]
    resolved = int((sub["resolved_flag"] == 1).sum())
    active = int((sub["resolved_flag"] == 0).sum())
    delinq_active = int(((sub["resolved_flag"] == 0) & (sub["delinquent_flag"] == 1)).sum())
    co_count = int(len(co))
    fp_count = int((sub["loan_status"] == "Fully Paid").sum())

    co_exp = float(co["funded_amnt"].sum())
    co_prn = float(co["total_rec_prncp"].sum())
    co_int = float(co["total_rec_int"].sum())
    co_rec = float(co["recoveries"].sum())
    unrec = float((co["funded_amnt"] - co["total_rec_prncp"] - co["recoveries"]).sum())

    return {
        "total_loans": n,
        "total_loan_amount": round(float(sub["loan_amnt"].sum()), 2),
        "total_funded_exposure": round(float(sub["funded_amnt"].sum()), 2),
        "avg_loan_amount": round(float(sub["loan_amnt"].mean()), 2),
        "avg_int_rate": round(float(sub["int_rate"].mean()), 4),
        "avg_fico_score": round(float(sub["fico_score"].mean()), 4),
        "median_annual_inc": round(float(sub["annual_inc"].median()), 2),
        "fully_paid_loans": fp_count,
        "charged_off_loans": co_count,
        "resolved_loans": resolved,
        "active_loans": active,
        "delinquent_active_loans": delinq_active,
        "resolved_charge_off_rate": round(co_count / resolved * 100, 4) if resolved else 0.0,
        "active_delinquency_rate": round(delinq_active / active * 100, 4) if active else 0.0,
        "total_payments_received": round(float(sub["total_pymnt"].sum()), 2),
        "total_principal_received": round(float(sub["total_rec_prncp"].sum()), 2),
        "total_interest_received": round(float(sub["total_rec_int"].sum()), 2),
        "total_recoveries": round(float(sub["recoveries"].sum()), 2),
        "charged_off_exposure": round(co_exp, 2),
        "co_principal_recovered": round(co_prn, 2),
        "co_interest_recovered": round(co_int, 2),
        "co_recoveries": round(co_rec, 2),
        "recovery_rate_pct": round(co_rec / co_exp * 100, 4) if co_exp else 0.0,
        "estimated_unrecovered_principal": round(unrec, 2),
        "estimated_net_loss_pct": round(unrec / co_exp * 100, 4) if co_exp else 0.0,
    }


def main() -> None:
    df = pd.read_csv(CSV_PATH)
    assert len(df) == 10000, f"Expected 10,000 rows, found {len(df)}"
    assert df["id"].nunique() == len(df), "Duplicate loan IDs found"

    # Confirm all recoveries occur on Charged Off loans for transparent reconciliation.
    non_co_rec = float(df.loc[df["loan_status"] != "Charged Off", "recoveries"].sum())
    assert abs(non_co_rec) < 1e-6, f"Unexpected non-charged-off recoveries: {non_co_rec}"

    OUT_DATA_DIR.mkdir(parents=True, exist_ok=True)
    OUT_TEST_PATH.parent.mkdir(parents=True, exist_ok=True)

    dicts: dict[str, list[str]] = {}
    encoded_cats: dict[str, list[int]] = {}
    for col in CAT_COLS:
        vals = df[col].fillna("").astype(str).tolist()
        uniq = sorted(set(vals))
        idx_map = {v: i for i, v in enumerate(uniq)}
        dicts[col] = uniq
        encoded_cats[col] = [idx_map[v] for v in vals]

    rows: list[list] = []
    for i in range(len(df)):
        cat_part = [encoded_cats[c][i] for c in CAT_COLS]
        num_part = []
        for c in NUM_COLS:
            val = df[c].iat[i]
            if pd.isna(val):
                num_part.append(None)
            elif c in INT_COLS:
                num_part.append(int(val))
            else:
                num_part.append(round(float(val), 4))
        rows.append(cat_part + num_part)

    shard_count = math.ceil(len(rows) / SHARD_SIZE)
    shard_files: list[str] = []
    for s in range(shard_count):
        chunk = rows[s * SHARD_SIZE : (s + 1) * SHARD_SIZE]
        fname = f"loans-part-{s}.json"
        (OUT_DATA_DIR / fname).write_text(
            json.dumps(chunk, separators=(",", ":")), encoding="utf-8"
        )
        shard_files.append(fname)

    meta = {
        "datasetVersion": "lending-club-2015-12-sample-10k",
        "totalRecords": len(df),
        "shards": shard_files,
        "catCols": CAT_COLS,
        "numCols": NUM_COLS,
        "dicts": dicts,
        "cohortInfo": {
            "issueDateMin": str(df["issue_date"].min()),
            "issueDateMax": str(df["issue_date"].max()),
            "issueYears": sorted(int(y) for y in df["issue_year"].unique()),
            "lastPaymentDateMin": str(df["last_payment_date"].dropna().min()),
            "lastPaymentDateMax": str(df["last_payment_date"].dropna().max()),
            "missingLastPaymentCount": int(df["last_payment_date"].isna().sum()),
            "excludedPiiFields": ["emp_title", "zip_code"],
        },
    }
    (OUT_DATA_DIR / "meta.json").write_text(
        json.dumps(meta, separators=(",", ":")), encoding="utf-8"
    )

    # Reconcile baseline + multi-filter validation scenarios.
    baseline = {
        "scenario_a_unfiltered": compute_summary(df),
        "scenario_b_grade_c": compute_summary(df[df["grade"] == "C"]),
        "scenario_c_grade_c_60m": compute_summary(
            df[(df["grade"] == "C") & (df["term_months"] == 60)]
        ),
        "scenario_d_fair_debt_co": compute_summary(
            df[
                (df["fico_band"] == "Fair")
                & (df["purpose"] == "debt_consolidation")
                & (df["loan_status"] == "Charged Off")
            ]
        ),
        "scenario_e_empty": compute_summary(
            df[(df["grade"] == "A") & (df["fico_band"] == "Fair") & (df["loan_status"] == "Charged Off")]
        ),
        "grade_breakdown": {
            g: compute_summary(df[df["grade"] == g]) for g in sorted(df["grade"].unique())
        },
    }
    OUT_TEST_PATH.write_text(json.dumps(baseline, indent=2), encoding="utf-8")

    print(f"Exported {len(df)} records across {shard_count} shards to {OUT_DATA_DIR}")
    print("Scenario A summary:", json.dumps(baseline["scenario_a_unfiltered"]))


if __name__ == "__main__":
    main()
