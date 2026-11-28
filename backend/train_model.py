"""Train and evaluate the prototype Random Forest from the committed CSV."""
from __future__ import annotations

import hashlib
import json
import time
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parent
DATASET_PATH = ROOT / "data" / "synthetic_karhutla.csv"
MODEL_PATH = ROOT / "models" / "random_forest_model.joblib"
METADATA_PATH = ROOT / "models" / "model_metadata.json"
FEATURES = ["temperature", "humidity", "rainfall", "vegetation"]
NUMERIC_FEATURES = ["temperature", "humidity", "rainfall"]
TARGET = "risk_category"
CLASS_ORDER = ["Rendah", "Sedang", "Tinggi", "Sangat Tinggi"]
TEST_SIZE = 0.30
SPLIT_SEED = 42
MODEL_PARAMETERS = {
    "n_estimators": 300,
    "min_samples_leaf": 2,
    "max_features": "sqrt",
    "class_weight": "balanced",
    "random_state": 42,
    "n_jobs": -1,
}


def train() -> dict[str, object]:
    if not DATASET_PATH.is_file():
        raise FileNotFoundError(f"Training dataset is missing: {DATASET_PATH}")
    frame = pd.read_csv(DATASET_PATH)
    expected_columns = FEATURES + [TARGET]
    if frame.columns.tolist() != expected_columns:
        raise ValueError(f"Expected columns in order {expected_columns}, received {frame.columns.tolist()}")
    if frame.empty or frame.isna().any().any():
        raise ValueError("Dataset must contain rows and no missing values")
    if frame.duplicated().any():
        raise ValueError("Dataset contains duplicate rows")
    if set(frame[TARGET].unique()) != set(CLASS_ORDER):
        raise ValueError(f"Labels must contain exactly {CLASS_ORDER}")
    if not frame["vegetation"].isin(["Lembap", "Sedang", "Kering"]).all():
        raise ValueError("Vegetation must be one of: Lembap, Sedang, Kering")
    for feature, lower, upper in (("temperature", 0, 60), ("humidity", 0, 100), ("rainfall", 0, 500)):
        if not pd.to_numeric(frame[feature], errors="coerce").between(lower, upper).all():
            raise ValueError(f"{feature} must be numeric and between {lower} and {upper}")

    x = frame[FEATURES].copy()
    y = frame[TARGET].copy()
    row_indices = np.arange(len(frame))
    x_train, x_test, y_train, y_test, train_indices, test_indices = train_test_split(
        x, y, row_indices, test_size=TEST_SIZE, random_state=SPLIT_SEED, stratify=y
    )
    if set(train_indices).intersection(test_indices) or len(train_indices) + len(test_indices) != len(frame):
        raise ValueError("Training and testing rows must form a disjoint partition of the dataset")
    preprocessing = ColumnTransformer(
        transformers=[
            ("numeric", "passthrough", NUMERIC_FEATURES),
            ("vegetation", OneHotEncoder(handle_unknown="error"), ["vegetation"]),
        ],
        remainder="drop",
    )
    pipeline = Pipeline(
        steps=[
            ("preprocessing", preprocessing),
            ("classifier", RandomForestClassifier(**MODEL_PARAMETERS)),
        ]
    )

    training_started = time.perf_counter()
    pipeline.fit(x_train, y_train)
    training_seconds = time.perf_counter() - training_started
    predictions = pipeline.predict(x_test)
    report = classification_report(y_test, predictions, labels=CLASS_ORDER, output_dict=True, zero_division=0)
    matrix = confusion_matrix(y_test, predictions, labels=CLASS_ORDER)

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)
    digest = hashlib.sha256(DATASET_PATH.read_bytes()).hexdigest()
    metadata: dict[str, object] = {
        "algorithm": "Random Forest Classifier",
        "library": "scikit-learn",
        "sklearn_version": sklearn.__version__,
        "dataset": {
            "file": "data/synthetic_karhutla.csv",
            "provenance": "SYNTHETIC SIMULATION generated from fixed class-conditioned distributions; not observed fire or field measurements.",
            "rows": int(len(frame)),
            "columns": expected_columns,
            "sha256": digest,
            "missing_cells": int(frame.isna().sum().sum()),
            "duplicate_rows": int(frame.duplicated().sum()),
        },
        "features": FEATURES,
        "preprocessing": {
            "numeric_features": NUMERIC_FEATURES,
            "categorical_features": ["vegetation"],
            "categorical_encoder": "OneHotEncoder(handle_unknown='error')",
            "stored_with_classifier_in_pipeline": True,
        },
        "classes": CLASS_ORDER,
        "split": {
            "method": "train_test_split(stratify=y)",
            "train_fraction": 1 - TEST_SIZE,
            "test_fraction": TEST_SIZE,
            "random_state": SPLIT_SEED,
            "train_rows": int(len(train_indices)),
            "test_rows": int(len(test_indices)),
            "train_class_counts": {label: int(count) for label, count in y_train.value_counts().reindex(CLASS_ORDER, fill_value=0).items()},
            "test_class_counts": {label: int(count) for label, count in y_test.value_counts().reindex(CLASS_ORDER, fill_value=0).items()},
            "train_row_indices": train_indices.tolist(),
            "test_row_indices": test_indices.tolist(),
        },
        "parameters": MODEL_PARAMETERS,
        "evaluation": {
            "evaluated_on": "held-out stratified test split only",
            "accuracy": float(accuracy_score(y_test, predictions)),
            "precision_macro": float(report["macro avg"]["precision"]),
            "recall_macro": float(report["macro avg"]["recall"]),
            "f1_macro": float(report["macro avg"]["f1-score"]),
            "classification_report": report,
            "confusion_matrix": matrix.tolist(),
            "confusion_matrix_labels": CLASS_ORDER,
        },
        "training_seconds": round(training_seconds, 6),
        "trained_at_utc": datetime.now(timezone.utc).isoformat(),
        "model_file": "models/random_forest_model.joblib",
    }
    METADATA_PATH.write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"dataset_rows": len(frame), "train_rows": len(train_indices), "test_rows": len(test_indices), "accuracy": metadata["evaluation"]["accuracy"], "precision_macro": metadata["evaluation"]["precision_macro"], "recall_macro": metadata["evaluation"]["recall_macro"], "f1_macro": metadata["evaluation"]["f1_macro"], "model_file": str(MODEL_PATH), "metadata_file": str(METADATA_PATH)}, ensure_ascii=False, indent=2))
    return metadata


if __name__ == "__main__":
    train()
