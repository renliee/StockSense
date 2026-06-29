from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from datetime import datetime
from pathlib import Path
import joblib
import pandas as pd

# Path setup - frontend ada di sebelah folder backend
FRONTEND_DIR = Path(__file__).parent.parent / "frontend"

# Load model bundle (model + features + encoders + thresholds)
bundle = joblib.load("predict_demand_model.pkl")
model = bundle["model"]
FEATURES = bundle["features"]
THRESHOLDS = bundle["thresholds"]

app = FastAPI(title="StockSense API")

# CORS dibikin permissive biar fleksibel kalau ada yg akses dari beda port pas dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class UserInput(BaseModel):
    store: int
    product: int
    category: int
    region: int
    inventory: int
    units_ordered: int
    demand_forecast: int
    price: int
    disc: int
    weather: int
    holiday: int
    competitor_pricing: int
    seasonality: int


def build_feature_row(data: UserInput) -> pd.DataFrame:
    """Bikin satu baris fitur dari input user, sesuai urutan FEATURES di notebook.

    Lag/rolling features pake demand_forecast sebagai proxy. Di production beneran,
    lag/rolling biasanya di-lookup dari database transaksi historis.
    """
    now = datetime.now()
    df_proxy = float(data.demand_forecast)

    row = {
        "Inventory Level": data.inventory,
        "Units Ordered": data.units_ordered,
        "Demand Forecast": data.demand_forecast,
        "Price": data.price,
        "Discount": data.disc,
        "Competitor Pricing": data.competitor_pricing,
        "Holiday/Promotion": data.holiday,

        "price_vs_competitor": data.price - data.competitor_pricing,
        "discounted_price": data.price * (1 - data.disc / 100.0),
        "discount_flag": 1 if data.disc > 0 else 0,

        "year": now.year,
        "month": now.month,
        "day": now.day,
        "day_of_week": now.weekday(),
        "week_of_year": int(now.isocalendar()[1]),
        "is_weekend": 1 if now.weekday() >= 5 else 0,

        "units_sold_lag_1": df_proxy,
        "units_sold_lag_7": df_proxy,
        "units_sold_lag_14": df_proxy,
        "units_sold_roll_mean_7": df_proxy,
        "units_sold_roll_std_7": 0.0,
        "units_sold_roll_mean_14": df_proxy,

        "Store ID_enc": data.store,
        "Product ID_enc": data.product,
        "Category_enc": data.category,
        "Region_enc": data.region,
        "Weather Condition_enc": data.weather,
        "Seasonality_enc": data.seasonality,
    }

    return pd.DataFrame([row])[FEATURES]


def classify_status(inventory: float, predicted_demand: float):
    """Klasifikasi status pake days-of-cover dengan threshold data-driven."""
    eps = 1e-3
    days_of_cover = inventory / max(predicted_demand, eps)

    if days_of_cover < THRESHOLDS["low"]:
        status = "Understock"
    elif days_of_cover > THRESHOLDS["high"]:
        status = "Overstock"
    else:
        status = "Balance"

    return status, days_of_cover


@app.post("/predict")
def predict(data: UserInput):
    X = build_feature_row(data)
    prediction = float(model.predict(X)[0])
    status, stock_ratio = classify_status(data.inventory, prediction)

    print(f"Prediction: {prediction:.2f}, Status: {status}, Days: {stock_ratio:.2f}")

    return {
        "prediction": prediction,
        "status": status,
        "stock_ratio": stock_ratio,
    }


@app.get("/health")
def health():
    return {"status": "ok", "model_features": len(FEATURES)}


# Mount frontend di paling bawah, biar API routes match dulu.
# html=True bikin index.html auto-serve waktu akses ke /
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
