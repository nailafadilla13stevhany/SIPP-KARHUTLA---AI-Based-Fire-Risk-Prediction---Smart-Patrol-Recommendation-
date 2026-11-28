import unittest

import app as backend


class PredictionApiTests(unittest.TestCase):
    def setUp(self):
        self.client = backend.app.test_client()

    def test_health_reports_model_loaded(self):
        for path in ("/health", "/api/health"):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertTrue(response.json["model_available"])

    def test_predict_returns_model_classes_and_probabilities(self):
        response = self.client.post("/api/predict", json={"temperature": 34, "humidity": 45, "rainfall": 2, "vegetation": "Kering"})
        self.assertEqual(response.status_code, 200)
        result = response.json["prediction"]
        self.assertIn(result["risk_category"], backend.CLASS_ORDER)
        self.assertEqual(list(result["class_probabilities"]), backend.CLASS_ORDER)
        self.assertAlmostEqual(sum(result["class_probabilities"].values()), 1.0)
        self.assertEqual(result["model"], "Random Forest Classifier")

    def test_invalid_inputs_are_rejected(self):
        invalid_cases = [
            ({"temperature": 61, "humidity": 45, "rainfall": 2, "vegetation": "Kering"}, 400),
            ({"temperature": True, "humidity": 45, "rainfall": 2, "vegetation": "Kering"}, 400),
            ({"temperature": 34, "humidity": 45, "rainfall": 2, "vegetation": "Basah"}, 400),
            ({"temperature": 34, "humidity": 45, "vegetation": "Kering"}, 400),
        ]
        for payload, expected_status in invalid_cases:
            with self.subTest(payload=payload):
                self.assertEqual(self.client.post("/api/predict", json=payload).status_code, expected_status)

    def test_model_info_contains_real_test_metrics(self):
        response = self.client.get("/api/model-info")
        self.assertEqual(response.status_code, 200)
        info = response.json["model"]
        self.assertEqual(info["dataset"]["rows"], 1600)
        self.assertEqual(info["split"]["train_rows"], 1120)
        self.assertEqual(info["split"]["test_rows"], 480)
        self.assertEqual(info["evaluation"]["evaluated_on"], "held-out stratified test split only")
        self.assertEqual(len(info["evaluation"]["confusion_matrix"]), 4)
        self.assertEqual(info["preprocessing"]["categorical_encoder"], "OneHotEncoder(handle_unknown='error')")

    def test_model_is_reloaded_and_predicts_with_persisted_pipeline(self):
        model, metadata = backend.load_model_artifacts()
        label, probabilities = backend.predict_one(model, {"temperature": 34, "humidity": 45, "rainfall": 2, "vegetation": "Kering"})
        self.assertIn(label, metadata["classes"])
        self.assertAlmostEqual(sum(probabilities.values()), 1.0)
        self.assertEqual(list(probabilities), backend.CLASS_ORDER)


if __name__ == "__main__":
    unittest.main()
