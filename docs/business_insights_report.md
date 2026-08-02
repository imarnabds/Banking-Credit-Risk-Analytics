# Business Insights Report: Banking Credit Risk & Loan Portfolio Analytics

**Date:** August 2026
**Subject:** Executive Summary of Credit Risk and Portfolio Performance

---

## 1. Portfolio Overview
The loan portfolio consists of **10,000 loans** representing a total original portfolio value of **$151.04 Million**. The average borrower FICO score stands at **697.85**. 

Currently, the portfolio exhibits an overall **Charge-Off Rate of 19.24%**, indicating that nearly 1 in 5 loans results in default. This elevated default rate represents a substantial headwind to profitability, particularly when paired with a highly depressed post-default **Recovery Rate of 8.57%**.

## 2. Highest Risk Grades
There is a stark and direct correlation between the assigned credit grade and the likelihood of default, confirming the general accuracy of the grading model but highlighting dangerous exposures at the lower end:
- **Grade A & B:** Perform well, with charge-off rates at roughly **5%** and **13%** respectively.
- **Grade E, F, & G:** Represent extreme risk. Charge-off rates scale aggressively from **42% (Grade E)** to **48% (Grade F)**, peaking at a staggering **56% for Grade G**. More than half of all Grade G loans are charged off.

## 3. Highest Risk FICO Bands
As expected, borrower credit scores are highly predictive of default. 
- Borrowers falling into the **"Fair" FICO band** exhibit the highest charge-off rate (well over 20%). 
- Conversely, those in the "Very Good" and "Exceptional" bands default at a significantly lower frequency (under 10%).

## 4. Highest Risk Loan Purposes
Loan purpose provides heavy signal into borrower distress:
- **Small Business:** Loans taken out for small business purposes exhibit the highest systemic risk, with a charge-off rate approaching **28%**. 
- **Vacation & Medical:** These discretionary or distress-related loan purposes also show elevated risk, with default rates clustering around **20-21%**.
- **Debt Consolidation:** While its charge-off rate is slightly lower than small business loans (~20%), it commands the vast majority of loan volume, making it the most significant driver of absolute financial loss.

## 5. Highest Risk States
Geographic concentration risk is highly evident. Certain states vastly underperform the national portfolio average of 19.24%:
- **Oklahoma (OK)** is an extreme outlier, with a charge-off rate exceeding **35%**.
- **Louisiana (LA)** follows closely at roughly **25%**.
- **Arkansas (AR), Mississippi (MS), and Kansas (KS)** all hover between **20% and 22%**.

## 6. Recovery Performance
When loans default, the bank struggles significantly to recoup its capital.
- Of the **1,713 charged-off loans**, the original exposure was **$27.13 Million**.
- Total combined post-default recoveries amount to only **$2.32 Million**.
- This results in a grim **Recovery Rate of 8.57%**, leaving an Estimated Unrecovered Principal of **$16.69 Million**.
- The ultimate Estimated Net Loss percentage on charged-off accounts settles at **61.54%**.

## 7. Loss Concentration
When observing total absolute dollar loss rather than just probability of default, the concentration is heavily skewed:
- **By Purpose:** **Debt Consolidation** represents the overwhelming majority of total estimated losses simply due to the massive volume of loans issued for this purpose. 
- **By Cross-Section:** The largest absolute dollar losses reside in the intersection of **Debt Consolidation** and **Grades C, D, and E**. While Grades F and G default more frequently, Grades C, D, and E represent a much larger capital outlay.

---

## 8. Recommendations for Bank Management

Based on the data, we strongly recommend the following strategic pivots:

1. **Tighten Underwriting for High-Risk Grades:** Halt or severely restrict origination of **Grade F and G** loans. With default rates hovering around 50%, the risk premium collected in interest is mathematically unlikely to cover the principal loss, resulting in negative expected value.
2. **Review Small Business Lending Policy:** Small business loans represent the highest proportional risk. Management should implement stricter verification of business financials and potentially require collateral backing for these loans.
3. **Overhaul Collections Strategy:** A recovery rate of 8.57% is exceptionally poor. We recommend auditing the current collections agency partners, considering earlier interventions on delinquent accounts, or selling bad debt earlier in the default cycle to guarantee higher immediate capital recovery.
4. **Geographic Risk Mitigation:** The excessive default rate in Oklahoma (>35%) warrants an immediate freeze or deep review of lending practices in that state. Consider localized macroeconomic factors (e.g., energy sector downturns) that may be driving localized distress.
5. **Re-evaluate 60-Month Terms:** 60-month terms default at nearly double the rate of 36-month terms. The bank should limit extended-term loans strictly to high-FICO, Grade A/B borrowers.
