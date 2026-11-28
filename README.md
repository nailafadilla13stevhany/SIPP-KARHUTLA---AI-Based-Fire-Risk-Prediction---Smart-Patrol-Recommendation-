# SIPP Karhutla — prototipe Random Forest

Modul prediksi kini menggunakan model `RandomForestClassifier` Scikit-learn yang dilatih, dievaluasi pada holdout test set, disimpan dengan joblib, lalu dimuat sekali oleh Flask API. Aplikasi mempertahankan halaman dan penyimpanan prototipe yang sudah ada; hasil prediksi baru diteruskan ke dashboard, peta, riwayat, dan rekomendasi patroli.

## Dataset dan batasan

Repository tidak menyediakan dataset tabular eksperimen SIPP Karhutla. Karena itu `backend/data/synthetic_karhutla.csv` adalah dataset **sintetis untuk pengembangan dan demonstrasi**, bukan data cuaca, kejadian kebakaran, atau observasi lapangan. Dataset berisi 1.600 baris, 4 fitur (`temperature`, `humidity`, `rainfall`, `vegetation`) dan label `risk_category` dalam empat kelas. Tiap kelas disimulasikan sebanyak 400 baris menggunakan distribusi tetap yang dapat direproduksi dengan seed `20261128`; label tidak dihasilkan melalui skor risiko atau aturan if-else. Jangan gunakan metrik atau prediksi ini untuk keputusan operasional maupun mengklaim validasi lapangan.

Generator `backend/generate_dataset.py` hanya untuk reproduksi dataset. File CSV yang tersimpan dan di-commit itulah input aktual proses training; prediksi API tidak membuat ulang dataset atau melatih ulang model.

## Eksperimen yang tersimpan

- Pembagian: stratified 70% training / 30% testing (`random_state=42`), 1.120 baris train dan 480 baris test.
- Preprocessing: tiga fitur numerik diteruskan; `vegetation` di-one-hot-encode dalam satu pipeline yang ikut disimpan.
- Model: `RandomForestClassifier`, `n_estimators=300`, `min_samples_leaf=2`, `max_features="sqrt"`, `class_weight="balanced"`, `random_state=42`.
- Evaluasi aktual holdout test pada training ini: accuracy `0.8104`, macro precision `0.8139`, macro recall `0.8104`, macro F1 `0.8117`. Confusion matrix, metrik per kelas, row indices train/test, versi Scikit-learn, hash dataset, dan waktu fit disimpan di `backend/models/model_metadata.json`; file metadata tersebut adalah sumber angka eksperimen yang otoritatif.
- Model terlatih: `backend/models/random_forest_model.joblib`.

Metrik tersebut hanya menggambarkan pemisahan dari simulasi sintetis ini. Dataset ini tidak cukup untuk menilai kemampuan model terhadap kebakaran nyata.

## Melatih dan menjalankan backend

Dari root repository:

```bash
python -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python backend/train_model.py
```

Jalankan ulang `backend/generate_dataset.py` hanya bila ingin mereproduksi CSV yang sama dari seed sumber; kemudian jalankan `train_model.py` untuk membuat ulang artefak model dan metadata.

```bash
cd backend
.venv/bin/python app.py
```

API lokal berjalan pada `http://localhost:5000`. Endpoint:

- `GET /health` — pemeriksaan kesehatan layanan untuk Render.
- `GET /api/health` — alias status ketersediaan model untuk integrasi aplikasi.
- `GET /api/model-info` — fitur, kelas, dataset, split, metrik, confusion matrix, dan parameter eksperimen.
- `POST /api/predict` — menerima JSON `{ "temperature": 34, "humidity": 45, "rainfall": 2, "vegetation": "Kering" }`; validasi rentang suhu 0–60, kelembapan 0–100, hujan 0–500, dan vegetasi `Lembap`, `Sedang`, atau `Kering`. Respons kategori berasal dari `model.predict()`; probabilitas berasal dari `model.predict_proba()`.

Pengujian backend: `cd backend && .venv/bin/python -m unittest test_app.py`.

## Menghubungkan frontend dan deployment

- Frontend memanggil route same-origin `/api/predict`; route Next.js meneruskan permintaan ke API Python. Ini menjaga preview browser tetap dapat mengakses backend lokal dari sisi server tanpa meminta browser pengguna mengakses `localhost`.
- Pada development, route menggunakan `http://127.0.0.1:5000` hanya sebagai fallback lokal jika `NEXT_PUBLIC_API_BASE_URL` tidak disetel.
- Untuk deployment, deploy direktori `backend/` sebagai layanan Docker Python menggunakan `render.yaml` di root repository. Setelah deploy, set `CORS_ORIGINS` pada layanan API ke origin frontend Vercel yang tepat bila perlu akses lintas-origin langsung.
- Set `NEXT_PUBLIC_API_BASE_URL` pada lingkungan Preview dan Production Vercel ke URL publik layanan backend **tanpa** suffix `/api`, lalu redeploy frontend agar nilainya tersedia pada route server.
- Route produksi tidak memiliki fallback localhost. Jika API tidak terkonfigurasi, tidak tersedia, timeout, atau memberi respons tidak valid, UI menampilkan error dan tidak membuat hasil prediksi palsu.
- Penyimpanan riwayat prototipe, probabilitas, metrik ringkas dan status patroli tetap menggunakan LocalStorage browser; model, dataset, dan artefak training berada di backend.

Backend deployment belum dijalankan dari workspace ini, sehingga URL publik serta konfigurasi environment Vercel/Render perlu diisi setelah layanan tersebut dibuat. Sampai itu selesai, hasil Random Forest dapat diverifikasi melalui backend lokal, tetapi jangan mengklaim deployment produksi sudah terhubung.
