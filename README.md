# Tapak

Platform perbaikan rumah bertahap: pemilik rumah, pendamping, dan lembaga pendana dalam satu alur. Domain: **trytapak.com**.

| Folder | Isi |
|---|---|
| `frontend/` | Next.js 15 (App Router, Tailwind v4). Landing, alur pemilik rumah, pendamping, dan dashboard lembaga |
| `backend/` | FastAPI (modular monolith) + worker Celery, PostgreSQL/PostGIS, Redis. Lihat `backend/README.md` dan `backend/API.md` |
| `ai/` | Layanan AI: Gemini lewat Vertex AI untuk menilai foto rumah. Lihat `ai/README.md` |
| `deploy/` | Konfigurasi Caddy (HTTPS otomatis) |
| `.github/workflows/` | CI (lint, tes, build) dan deploy ke VPS |

## Menjalankan lokal

```bash
# backend
cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8080

# frontend (terminal lain)
cd frontend && npm ci && NEXT_PUBLIC_USE_MOCK=false API_INTERNAL_URL=http://localhost:8080 npm run dev
```

Tanpa backend, frontend jalan dengan data contoh (`NEXT_PUBLIC_USE_MOCK=true`).

## Deploy (VPS + Docker)

1. Arahkan DNS `trytapak.com` dan `www` ke IP VPS. Pasang Docker dan Compose.
2. Di VPS: `git clone <repo> ~/tapak && cd ~/tapak && cp .env.example .env`, isi `.env` (kata sandi database, `TAPAK_SECRET` acak).
3. `docker compose up -d --build`. Caddy mengurus sertifikat HTTPS sendiri; hanya port 80/443 yang terbuka.
4. AI (opsional): taruh service account JSON di `ai/credentials/vertex-sa.json`, isi `GOOGLE_CLOUD_PROJECT` dan `TAPAK_AI_TOKEN` di `.env`, lalu set `TAPAK_ENGINE=ai`.
5. Otomatis tiap push ke `main`: tambahkan secret repo `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`. Workflow Deploy berjalan setelah CI lolos.

Catatan: pengiriman SMS OTP belum tersambung ke gateway. Selama `TAPAK_ENV=production`, kode OTP tidak dikembalikan di respons, jadi login belum bisa dipakai di produksi sampai gateway tersambung. Untuk uji coba pakai `TAPAK_ENV=staging`.
