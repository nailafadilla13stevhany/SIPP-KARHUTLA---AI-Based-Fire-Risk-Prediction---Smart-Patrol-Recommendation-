"""Load persisted model artifacts once and run typed single-row inference."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "models" / "random_forest_model.joblib"
METADATA_PATH = ROOT / "models" / "model_metadata.json"
FEATURES = ["temperature", "humidity", "rainfall", "vegetation"]
CLASS_ORDER = ["Rendah", "Sedang", "Tinggi", "Sangat Tinggi"]


class ModelUnavailableError(RuntimeError):
    pass


def load_model_artifacts() -> tuple[Any, dict[str, Any]]:
    if not MODEL_PATH.is_file() or not METADATA_PATH.is_file():
        raise ModelUnavailableError("Trained model and metadata are required before serving predictions")
    model = joblib.load(MODEL_PATH)
    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    if metadata.get("features") != FEATURES or metadata.get("classes") != CLASS_ORDER:
        raise ModelUnavailableError("Model feature order or class labels do not match the prediction API")
    return model, metadata


def predict_one(model: Any, features: dict[str, object]) -> tuple[str, dict[str, float]]:
    input_frame = pd.DataFrame([{feature: features[feature] for feature in FEATURES}], columns=FEATURES)
    predicted_label = str(model.predict(input_frame)[0])
    class_probabilities = model.predict_proba(input_frame)[0]
    classifier = model.named_steps["classifier"]
    probability_by_class = {str(label): float(probability) for label, probability in zip(classifier.classes_, class_probabilities, strict=True)}
    if predicted_label not in CLASS_ORDER or set(probability_by_class) != set(CLASS_ORDER):
        raise ModelUnavailableError("Loaded model returned an unexpected target class")
    return predicted_label, {label: probability_by_class[label] for label in CLASS_ORDER}
