# StockSense — Demand Prediction with XGBoost

Sistem prediksi demand inventaris ritel pakai XGBoost. Stack: FastAPI (serve API + static frontend), vanilla HTML/CSS/JS, Jupyter notebook untuk training.

## Struktur

```
.
├── notebook/
│   ├── training.ipynb              # Pipeline ML lengkap (EDA → modeling → eval → ceiling analysis)
│   ├── metrics.json                # Hasil evaluasi
│   └── predict_demand_model.pkl    # Model bundle
├── backend/
│   ├── app.py                      # FastAPI server (serve API + mount frontend static)
│   ├── requirements.txt
│   └── predict_demand_model.pkl    # Copy dari notebook
├── frontend/
│   ├── index.html                  # Dashboard
│   ├── predict.html                # Form prediksi
│   ├── results.html                # History
│   ├── style.css
│   ├── script.js
│   └── metrics.json                # Copy dari notebook
└── dataset/
    └── retail_store_inventory.csv
```

## Cara Run Local

```bash
# 1. Install deps
pip install -r backend/requirements.txt

# 2. Run server (single command, frontend ikut ke-serve)
cd backend
uvicorn app:app --reload
```

Buka browser: `http://127.0.0.1:8000/`

- `/` → Dashboard
- `/predict.html` → Form prediksi
- `/results.html` → History prediksi
- `/predict` (POST) → API endpoint
- `/docs` → Swagger UI (auto-generated)

## Hasil Model

| Metric | Value |
|---|---|
| XGBoost RMSE | 8.48 |
| XGBoost R² | 0.994 |
| Classification Accuracy | 92.12% |
| Macro F1 | 0.921 |
| Threshold days-of-cover | low=1.336, high=4.056 |

## DEPLOYMENT

This application is deployed using Hugging Face Spaces with Docker.

The deployed application is available at:

https://ren928-stocksense.hf.space


