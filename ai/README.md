# Tapak, layanan AI

FastAPI kecil yang memanggil Gemini lewat **Vertex AI** untuk menilai foto rumah. Dipanggil backend lewat jaringan internal docker (tidak dibuka ke publik).

## Endpoint
- `GET /health`: status dan apakah Gemini sudah terkonfigurasi.
- `POST /v1/photo-assessment` (multipart: `area` = `atap|dinding|lantai|kamar_mandi`, `file` = JPEG/PNG/WEBP maks 10 MB) mengembalikan
  `{area, terbaca, keyakinan (0..1), kondisi, kotak {x,y,w,h}|null, model}`.

`keyakinan` adalah skor kerusakan; ambang tampil (≥0,75 konfirmasi, 0,50–0,74 pertanyaan, <0,50 ditahan) dipegang backend (`backend/data/konfig.json`), bukan di sini. Foto yang tidak menampilkan bagian yang diminta, gelap, atau buram dinilai `terbaca=false` dengan skor 0, sehingga ditahan dan dicek tukang di lokasi. Model tidak memutuskan kelayakan atau bantuan, dan orang di foto diabaikan.

## Autentikasi Vertex AI
Pola sama dengan repo Ilmora (`utils/gemini_client.py`): **ADC** (`GOOGLE_CLOUD_PROJECT` + service account JSON di `ai/credentials/vertex-sa.json`, peran Vertex AI User) atau **Express Mode** (`GEMINI_API_KEY`). Lihat `.env.example`. Folder `credentials/` tidak ikut git.

## Menjalankan
```bash
pip install -r requirements.txt
GOOGLE_CLOUD_PROJECT=... GOOGLE_APPLICATION_CREDENTIALS=... uvicorn app.main:app --port 8090
pytest
```
Tes memakai model palsu, jadi tidak memanggil Vertex.

## Dipakai backend
Set `TAPAK_ENGINE=ai`, `TAPAK_AI_URL=http://ai:8000`, dan `TAPAK_AI_TOKEN` yang sama di backend dan api. Bila layanan ini mati, backend memakai mesin simulasi dan menandai hasilnya `simulasi-fallback`.
