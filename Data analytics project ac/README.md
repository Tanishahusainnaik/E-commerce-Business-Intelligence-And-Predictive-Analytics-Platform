# ShopSmart E-Commerce Analytics Platform
### AcceleratorX Data Analytics Capstone — FY 2023

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-blue?style=for-the-badge)](https://YOUR-USERNAME.github.io/shopsmart-analytics)

---

## 🔗 Live Demo
**[View Dashboard →](https://YOUR-USERNAME.github.io/shopsmart-analytics)**

---

## 📊 Project Overview

End-to-end data analytics solution for **ShopSmart**, a consumer electronics e-commerce company. Built as the final capstone project for the AcceleratorX Data Analytics Program.

**Dataset:** 5,000 transactions · 10,000 customers · 200 products · Jan–Dec 2023

---

## 🏆 Key Results

| Finding | Result |
|---------|--------|
| Total FY2023 Revenue | ₹67.4 Lakh |
| New Checkout Conversion Lift | **+68.1%** (p < 0.000001) |
| Revenue Prediction R² | **0.978** |
| Churn Model AUC | **0.94+** |
| VIP vs Occasional AOV | **+97%** (t = 20.13, p < 0.001) |
| Q4 Revenue Share | **36.8%** of annual |

---

## 📁 Deliverables

| # | Deliverable | File |
|---|------------|------|
| 1 | Excel Workbook + SQL Scripts | `ShopSmart_Analysis.xlsx`, `schema.sql`, `queries.sql` |
| 2 | Statistical Analysis Report | `ShopSmart_Statistical_Report.pdf` |
| 3 | Python Jupyter Notebook | `analysis.ipynb` |
| 4 | AI-Assisted Analysis | `ShopSmart_AI_Analysis.jsx`, `ShopSmart_AI_Tools_Documentation.docx` |
| 5 | Interactive Dashboard | `ShopSmart_Dashboard.twbx` (Tableau) |
| 6 | dbt Data Pipeline | `ShopSmart_dbt_Pipeline.zip` |
| 7 | Final Presentation | `ShopSmart_Capstone_Presentation.pptx` |
| 8 | Live Web Demo | `index.html` (this repo) |

---

## 🛠️ Tech Stack

- **Python** — pandas, numpy, scikit-learn, matplotlib, seaborn, scipy
- **SQL** — MySQL / BigQuery (10 queries including window functions, CTEs)
- **Excel** — Pivot tables, VLOOKUP, IF/CASE formulas, charts
- **Tableau** — 3-page dashboard (.twbx)
- **dbt** — 3-model pipeline (staging → intermediate → mart)
- **AI Tools** — Claude (Anthropic), GitHub Copilot, BigQuery ML

---

## 📈 Business Questions Answered

1. **Which products perform best?** → Laptops = 40.4% of revenue. Top 10 all Laptops.
2. **Can we predict revenue?** → Yes. R² = 0.978. Each 100 orders = +₹1.43L revenue.
3. **Who are the best customers?** → VIPs spend 97% more. ~2,100 at churn risk.
4. **Is the new checkout better?** → Yes. +68% conversion. Implement immediately.
5. **What drives churn?** → Recency (#1 feature). RF AUC = 0.94+.
6. **Does price affect volume?** → No. r = 0.058, p = 0.418.

---

## 🚀 Setup Instructions

### Run the Jupyter Notebook
```bash
pip install pandas numpy matplotlib seaborn scikit-learn scipy
jupyter notebook analysis.ipynb
```

### Run the dbt Pipeline
```bash
pip install dbt-bigquery
cd dbt_project
dbt run
dbt test
```

### View the Dashboard
Open `index.html` in any browser — no setup required.

---

## 📞 Contact
AcceleratorX Data Analytics Batch 1 · 2024
