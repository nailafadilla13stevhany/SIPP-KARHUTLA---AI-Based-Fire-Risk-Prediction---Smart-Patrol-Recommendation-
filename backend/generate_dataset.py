"""Create a fixed, explicitly synthetic training table for prototype experiments.

Labels are sampled from class-conditioned simulation profiles, not derived from
hand-written risk scores or thresholds. This file is a generator; the committed
CSV it creates is the actual dataset used by train_model.py.
"""
from __future__ import annotations

import csv
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "data" / "synthetic_karhutla.csv"
SEED = 20261128
SAMPLES_PER_CLASS = 400
CLASSES = ("Rendah", "Sedang", "Tinggi", "Sangat Tinggi")
VEGETATION = ("Lembap", "Sedang", "Kering")

# Mean and standard deviation vectors for temperature, humidity, and rainfall.
# These are illustrative simulation distributions only, not measured field data.
PROFILES = {
    "Rendah": ((27.0, 78.0, 34.0), (2.0, 8.0, 13.0), (0.68, 0.27, 0.05)),
    "Sedang": ((29.5, 66.0, 18.0), (2.0, 9.0, 9.0), (0.34, 0.48, 0.18)),
    "Tinggi": ((32.0, 52.0, 7.0), (2.0, 9.0, 5.0), (0.12, 0.46, 0.42)),
    "Sangat Tinggi": ((34.0, 41.0, 2.0), (1.8, 8.0, 2.2), (0.04, 0.30, 0.66)),
}


def generate() -> None:
    rng = np.random.default_rng(SEED)
    rows: list[dict[str, object]] = []
    for label in CLASSES:
        means, deviations, vegetation_probabilities = PROFILES[label]
        weather = rng.normal(loc=means, scale=deviations, size=(SAMPLES_PER_CLASS, 3))
        temperatures = np.clip(weather[:, 0], 0, 60)
        humidity = np.clip(weather[:, 1], 0, 100)
        rainfall = np.clip(weather[:, 2], 0, 500)
        vegetation = rng.choice(VEGETATION, size=SAMPLES_PER_CLASS, p=vegetation_probabilities)
        rows.extend(
            {
                "temperature": round(float(temperatures[index]), 2),
                "humidity": round(float(humidity[index]), 2),
                "rainfall": round(float(rainfall[index]), 2),
                "vegetation": str(vegetation[index]),
                "risk_category": label,
            }
            for index in range(SAMPLES_PER_CLASS)
        )
    rng.shuffle(rows)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", newline="", encoding="utf-8") as dataset_file:
        writer = csv.DictWriter(dataset_file, fieldnames=("temperature", "humidity", "rainfall", "vegetation", "risk_category"))
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} synthetic rows to {OUTPUT}")


if __name__ == "__main__":
    generate()
