# ==========================================
# MEDISHARE - MACHINE LEARNING SERVICE
# ==========================================

from pathlib import Path
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import math
import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, ConfigDict


# ==========================================
# FILE AND DIRECTORY CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

MODELS_DIR = BASE_DIR / "models"

DATASETS_DIR = BASE_DIR / "datasets"


# ==========================================
# MODEL STORAGE
# ==========================================

models = {}

regional_data = pd.DataFrame()

DEMO_NOTICE = (
    "Synthetic demonstration only. "
    "Predictions are advisory and do not establish "
    "medicine eligibility, safety or transfer approval."
)


# ==========================================
# LOAD TRAINED MACHINE LEARNING MODELS
# ==========================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    global regional_data

    print("\n======================================")
    print("STARTING MEDISHARE ML SERVICE")
    print("======================================")

    try:

        models["demand"] = joblib.load(
            MODELS_DIR / "demand_model.joblib"
        )

        print("Demand prediction model loaded!")

        models["wastage"] = joblib.load(
            MODELS_DIR / "wastage_model.joblib"
        )

        print("Wastage risk model loaded!")

        models["hotspot"] = joblib.load(
            MODELS_DIR / "hotspot_model.joblib"
        )

        print("Demand hotspot model loaded!")

        regional_data = pd.read_csv(
            DATASETS_DIR / "regional_clusters.csv"
        )

        print("Regional dataset loaded!")

        print("--------------------------------------")
        print("All MediShare ML models loaded successfully!")
        print("ML Service is ready!")
        print("======================================\n")

    except Exception as error:

        models.clear()

        print("Error loading ML resources:")
        print(error)

        raise RuntimeError(
            "Unable to load MediShare ML resources."
        ) from error

    yield

    models.clear()

    regional_data = pd.DataFrame()

    print("MediShare ML Service stopped.")


# ==========================================
# CREATE FASTAPI APPLICATION
# ==========================================

app = FastAPI(

    title="MediShare Machine Learning API",

    description=(
        "Synthetic demo demand prediction, "
        "wastage risk classification, "
        "regional hotspot analysis and "
        "donor-recipient recommendations."
    ),

    version="1.0.0",

    lifespan=lifespan

)


# ==========================================
# SUPPORTED REGIONS AND CATEGORIES
# ==========================================

VALID_REGIONS = [

    "Garia",
    "Jadavpur",
    "Tollygunge",
    "Behala",
    "Salt Lake",
    "Dum Dum"

]

VALID_CATEGORIES = [

    "Analgesic",
    "Antibiotic",
    "Antidiabetic",
    "Cardiac",
    "Respiratory"

]


# ==========================================
# REQUEST SCHEMAS
# ==========================================

class DemandRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    region: str

    medicine_category: str

    month: int = Field(
        ge=1,
        le=12,
        strict=True
    )

    previous_month_demand: int = Field(
        ge=0,
        le=100000,
        strict=True
    )


class WastageRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    stock_quantity: int = Field(
        ge=0,
        le=100000,
        strict=True
    )

    days_to_expiry: int = Field(
        ge=1,
        le=3650,
        strict=True
    )

    previous_month_demand: int = Field(
        ge=0,
        le=100000,
        strict=True
    )


class MatchCandidate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    request_id: str = Field(
        pattern=r"^[a-fA-F0-9]{24}$"
    )

    medicine_id: str = Field(
        pattern=r"^[a-fA-F0-9]{24}$"
    )

    requested_quantity: int = Field(
        gt=0,
        le=100000,
        strict=True
    )

    available_quantity: int = Field(
        ge=0,
        le=100000,
        strict=True
    )

    created_at: datetime


class MatchRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    candidates: list[MatchCandidate] = Field(
        max_length=500
    )


# ==========================================
# HELPER FUNCTION
# ==========================================

def get_model(model_name):

    model = models.get(model_name)

    if model is None:

        raise HTTPException(
            status_code=503,
            detail="Requested ML model is unavailable."
        )

    return model


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():

    return {

        "success": True,

        "project": "MediShare",

        "service": "Machine Learning API",

        "message": "MediShare ML Service is running!",

        "version": "1.0.0",

        "demo_only": True,

        "documentation": "/docs"

    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health_check():

    ready = (

        all(
            name in models
            for name in ["demand", "wastage", "hotspot"]
        )

        and not regional_data.empty

    )

    return {

        "success": ready,

        "status": "running" if ready else "unavailable",

        "models_loaded": ready,

        "models": {

            "demand": "demand" in models,

            "wastage": "wastage" in models,

            "hotspot": "hotspot" in models

        },

        "demo_only": True

    }


# ==========================================
# MODEL 1: DEMAND PREDICTION
# RANDOM FOREST REGRESSION
# ==========================================

@app.post("/predict-demand")
def predict_demand(data: DemandRequest):

    if data.region not in VALID_REGIONS:

        raise HTTPException(
            status_code=400,
            detail="Unsupported region."
        )

    if data.medicine_category not in VALID_CATEGORIES:

        raise HTTPException(
            status_code=400,
            detail="Unsupported medicine category."
        )

    try:

        model = get_model("demand")

        # Convert month into cyclical features

        month_sin = math.sin(
            2 * math.pi * data.month / 12
        )

        month_cos = math.cos(
            2 * math.pi * data.month / 12
        )

        # Prepare input data

        input_data = pd.DataFrame([{

            "region": data.region,

            "medicine_category":
                data.medicine_category,

            "month_sin": month_sin,

            "month_cos": month_cos,

            "previous_month_demand":
                data.previous_month_demand

        }])

        # Generate prediction

        prediction = float(
            model.predict(input_data)[0]
        )

        if not np.isfinite(prediction):

            raise ValueError(
                "Model returned an invalid prediction."
            )

        predicted_demand = max(
            0,
            round(prediction)
        )

        return {

            "success": True,

            "model": "Random Forest Regression",

            "region": data.region,

            "medicine_category":
                data.medicine_category,

            "month": data.month,

            "previous_month_demand":
                data.previous_month_demand,

            "predicted_monthly_demand":
                predicted_demand,

            "demo_only": True,

            "notice": DEMO_NOTICE

        }

    except HTTPException:

        raise

    except Exception as error:

        print("Demand prediction error:", error)

        raise HTTPException(

            status_code=500,

            detail="Demand prediction failed."

        )


# ==========================================
# MODEL 2: WASTAGE RISK PREDICTION
# DECISION TREE CLASSIFIER
# ==========================================

@app.post("/predict-wastage")
def predict_wastage(data: WastageRequest):

    try:

        model = get_model("wastage")

        input_data = pd.DataFrame([{

            "stock_quantity":
                data.stock_quantity,

            "days_to_expiry":
                data.days_to_expiry,

            "previous_month_demand":
                data.previous_month_demand

        }])

        prediction = model.predict(
            input_data
        )[0]

        prediction_label = str(
            prediction
        ).strip().upper()

        if prediction_label in ["1", "HIGH"]:

            risk_level = "HIGH"

            risk_class = 1

            recommendation = (
                "Prioritize inventory for "
                "administrative and professional review."
            )

        elif prediction_label in ["0", "LOW"]:

            risk_level = "LOW"

            risk_class = 0

            recommendation = (
                "Continue routine inventory monitoring."
            )

        else:

            raise ValueError(
                "Unrecognized wastage risk class."
            )

        confidence = None

        if hasattr(model, "predict_proba"):

            probabilities = model.predict_proba(
                input_data
            )[0]

            confidence = round(
                float(np.max(probabilities)) * 100,
                2
            )

        return {

            "success": True,

            "model": "Decision Tree Classifier",

            "stock_quantity":
                data.stock_quantity,

            "days_to_expiry":
                data.days_to_expiry,

            "previous_month_demand":
                data.previous_month_demand,

            "risk": risk_level,

            "risk_class": risk_class,

            "confidence": confidence,

            "recommendation": recommendation,

            "demo_only": True,

            "notice": DEMO_NOTICE

        }

    except HTTPException:

        raise

    except Exception as error:

        print("Wastage prediction error:", error)

        raise HTTPException(

            status_code=500,

            detail="Wastage risk prediction failed."

        )


# ==========================================
# MODEL 3: REGIONAL DEMAND HOTSPOTS
# K-MEANS CLUSTERING
# ==========================================

@app.get("/hotspots")
def get_hotspots():

    try:

        model = get_model("hotspot")

        data = regional_data.copy()

        required_columns = [

            "average_demand",

            "average_stock",

            "risk_rate"

        ]

        if not all(
            column in data.columns
            for column in required_columns
        ):

            raise ValueError(
                "Regional dataset columns are missing."
            )

        # Predict regional clusters

        data["cluster"] = model.predict(
            data[required_columns]
        )

        # Convert NumPy values into JSON-compatible data

        data = data.astype(object).where(
            pd.notna(data),
            None
        )

        regions = data.to_dict(
            orient="records"
        )

        return {

            "success": True,

            "model": "K-Means Clustering",

            "total_regions": len(regions),

            "total_clusters": int(
                data["cluster"].nunique()
            ),

            "hotspots": regions,

            "demo_only": True,

            "notice": DEMO_NOTICE

        }

    except HTTPException:

        raise

    except Exception as error:

        print("Hotspot prediction error:", error)

        raise HTTPException(

            status_code=500,

            detail="Regional hotspot analysis failed."

        )


# ==========================================
# MODULE 4: SMART MATCHING
# QUANTITY FIT + FIFO RECOMMENDATION
# ==========================================

@app.post("/match")
def smart_matching(data: MatchRequest):

    try:

        recommendations = []

        seen_candidates = set()

        for candidate in data.candidates:

            candidate_key = (

                candidate.request_id,

                candidate.medicine_id

            )

            # Avoid duplicate recommendation pairs

            if candidate_key in seen_candidates:

                continue

            seen_candidates.add(candidate_key)

            # Recommend only full-quantity matches

            if (
                candidate.available_quantity
                < candidate.requested_quantity
            ):

                continue

            created_at = candidate.created_at

            if created_at.tzinfo is None:

                created_at = created_at.replace(
                    tzinfo=timezone.utc
                )

            recommendations.append({

                "request_id":
                    candidate.request_id,

                "medicine_id":
                    candidate.medicine_id,

                "requested_quantity":
                    candidate.requested_quantity,

                "available_quantity":
                    candidate.available_quantity,

                "suggested_quantity":
                    candidate.requested_quantity,

                "quantity_match": "FULL",

                "created_at":
                    created_at.astimezone(
                        timezone.utc
                    ).isoformat(),

                "status": "Recommendation Only"

            })

        # Prioritize older requests using FIFO

        recommendations.sort(

            key=lambda item: (

                datetime.fromisoformat(
                    item["created_at"]
                ),

                item["request_id"],

                item["medicine_id"]

            )

        )

        # Assign recommendation ranks

        for index, item in enumerate(
            recommendations,
            start=1
        ):

            item["rank"] = index

        return {

            "success": True,

            "algorithm": "Quantity Fit + FIFO",

            "total_candidates":
                len(data.candidates),

            "total_matches":
                len(recommendations),

            "matches": recommendations,

            "demo_only": True,

            "notice": (
                "Recommendations are not reservations "
                "or transfer approvals. The Node.js "
                "backend must validate organization "
                "verification and current inventory. "
                "Authorized professional review is "
                "required before any real transfer."
            )

        }

    except Exception as error:

        print("Matching error:", error)

        raise HTTPException(

            status_code=500,

            detail="Smart matching failed."

        )