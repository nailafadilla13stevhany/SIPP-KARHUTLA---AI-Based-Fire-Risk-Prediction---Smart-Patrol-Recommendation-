from __future__ import annotations

import logging
import os

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import BadRequest

from predict import ModelUnavailableError, load_model_artifacts, predict_one

FEATURES = ["temperature", "humidity", "rainfall", "vegetation"]
CLASS_ORDER = ["Rendah", "Sedang", "Tinggi", "Sangat Tinggi"]
VEGETATION_VALUES = {"Lembap", "Sedang", "Kering"}
MODEL_NAME = "Random Forest Classifier"

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("karhutla-api")
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4096
app.json.sort_keys = False
allowed_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,https://karh.vercel.app").split(",") if origin.strip()]
CORS(app, resources={r"/(api/.*|health)": {"origins": allowed_origins}}, methods=["GET", "POST", "OPTIONS"], allow_headers=["Content-Type"])

try:
    model, metadata = load_model_artifacts()
except ModelUnavailableError:
    model = None
    metadata = None
    logger.warning("Trained model or metadata file not found; API prediction is disabled")
except Exception:
    model = None
    metadata = None
    logger.exception("Unable to load the trained Random Forest model")


def error_response(message: str, status: int):
    return jsonify({"success": False, "error": message}), status


def validate_payload(payload: object) -> tuple[dict[str, object] | None, str | None]:
    if not isinstance(payload, dict):
        return None, "Request body must be a JSON object"
    missing = [feature for feature in FEATURES if feature not in payload]
    if missing:
        return None, f"Missing required fields: {', '.join(missing)}"
    values: dict[str, object] = {}
    for feature, lower, upper in (("temperature", 0, 60), ("humidity", 0, 100), ("rainfall", 0, 500)):
        value = payload[feature]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return None, f"{feature} must be a number"
        if not lower <= value <= upper:
            return None, f"{feature} must be between {lower} and {upper}"
        values[feature] = float(value)
    vegetation = payload["vegetation"]
    if not isinstance(vegetation, str) or vegetation not in VEGETATION_VALUES:
        return None, "vegetation must be one of: Lembap, Sedang, Kering"
    values["vegetation"] = vegetation
    return values, None


@app.get("/health")
@app.get("/api/health")
def health():
    return jsonify({"success": True, "model_available": model is not None})


@app.get("/api/model-info")
def model_info():
    if metadata is None:
        return error_response("Trained model and evaluation metadata are not available", 503)
    return jsonify({
        "success": True,
        "model": metadata,
    })


@app.post("/api/predict")
def predict():
    if model is None or metadata is None:
        return error_response("Random Forest model is not available. Train the model before requesting predictions.", 503)
    try:
        if not request.is_json:
            return error_response("Content-Type must be application/json", 400)
        payload = request.get_json(silent=False)
        features, validation_error = validate_payload(payload)
        if validation_error:
            return error_response(validation_error, 400)
        predicted_label, probabilities = predict_one(model, features)
        evaluation = metadata["evaluation"]
        split = metadata["split"]
        dataset = metadata["dataset"]
        return jsonify({
            "success": True,
            "prediction": {
                "risk_category": predicted_label,
                "class_probabilities": probabilities,
                "model": MODEL_NAME,
                "trained_at_utc": metadata["trained_at_utc"],
                "dataset_provenance": dataset["provenance"],
                "evaluation": {
                    "dataset_rows": dataset["rows"],
                    "train_rows": split["train_rows"],
                    "test_rows": split["test_rows"],
                    "accuracy": evaluation["accuracy"],
                    "precision_macro": evaluation["precision_macro"],
                    "recall_macro": evaluation["recall_macro"],
                    "f1_macro": evaluation["f1_macro"],
                    "confusion_matrix": evaluation["confusion_matrix"],
                    "confusion_matrix_labels": evaluation["confusion_matrix_labels"],
                    "training_seconds": metadata["training_seconds"],
                },
            },
        })
    except BadRequest:
        return error_response("Request body must contain valid JSON", 400)
    except Exception:
        logger.exception("Prediction request failed")
        return error_response("Prediction failed because the model could not process this request", 500)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")))
