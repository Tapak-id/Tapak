# Tapak, backend

Satu backend FastAPI (modular monolith) untuk Tapak. Frontend ada di root repo ini (Next.js).
Prefix API: `/api/v1`. Dokumentasi interaktif: `/docs`.

## Menjalankan

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8080
pytest
```

Default memakai SQLite (`tapak.db`). Untuk PostgreSQL: `docker compose up --build` (folder ini).
Akun demo (dibuat saat database kosong): `pemilik@tapak.id` dan `pendana@tapak.id`, kata sandi `tapak123`.

## Aturan dibaca dari data, bukan kode

| File | Isi |
|---|---|
| `data/konfig.json` | ambang (jarak 50 m, terang 60, keyakinan 0,75 dan 0,50), daftar material/air/jamban layak, urutan prioritas, pemetaan tahap ke kelompok |
| `data/harga.json` | tabel harga per toko (contoh, diisi Tim) |
| `data/rab-template.json` | template tahap dan volume bawah/atas |

Aturan sama dengan frontend (`src/lib/engine`, `src/lib/geo.ts`, `src/lib/confidence.ts`):
- Cek lokasi: jarak + akurasi GPS kedua foto ≤ 50 m. Foto sesudah dibandingkan dengan foto sebelum pada tahap yang sama.
- Keyakinan AI: ≥ 0,75 konfirmasi, 0,50–0,74 pertanyaan, di bawah 0,50 ditahan. Skor tidak dikirim ke pemilik, hanya ke lembaga untuk audit.
- Biaya berupa rentang: bawah = harga termurah × volume minimum, atas = harga termahal × volume dengan cadangan.
- Kriteria K1–K4 menentukan tahap yang masuk rencana. Tahap keselamatan wajib dicek tukang.
- Lembaga tidak menerima alamat, nama rumah, atau koordinat; hanya kode berkas dan RT/RW.
- Aplikasi tidak memegang uang dan tidak membuat skor kredit. Realisasi biaya hanya dicatat.

## Alur

1. `POST /homes`, lalu `PUT /homes/{id}/profile`, lalu `POST /homes/{id}/photos` (kind: depan, atap, dinding, lantai, kamar_mandi, dapur).
2. `POST /homes/{id}/analyze` menghasilkan temuan, kriteria, dan rencana bertahap berupa rentang biaya.
3. `POST /homes/{id}/consents` memberi izin 6 bulan ke lembaga; `DELETE /consents/{id}` mencabut. Semua akses tercatat di `/homes/{id}/access-log`.
4. Per tahap: foto `sebelum` dan `sesudah`, `POST /stages/{id}/submit`, lalu lembaga `POST /stages/{id}/review`. Tahap berikutnya terbuka setelah tahap sebelumnya terverifikasi.
5. Lembaga: `PUT /funder/program`, `GET /funder/homes/{id}/coverage`, `GET /funder/report.csv`.

## Komponen tambahan

- **Worker AI (Celery + Redis):** `TAPAK_WORKER=celery` membuat `POST /homes/{id}/analyze` mengembalikan 202 dan menjalankan analisis di worker; pantau lewat `analysis_status` (`diproses`, `selesai`, `gagal`) di `GET /homes/{id}`. Tanpa variabel itu analisis jalan langsung di API. Jalankan semua dengan `docker compose up --build`.
- **PostGIS:** di PostgreSQL jarak dihitung dengan `ST_Distance` (geography); di SQLite atau jika PostGIS tidak ada, jatuh ke haversine. Hasil keduanya hampir sama.
- **PDF:** `GET /homes/{id}/berkas.pdf` (WeasyPrint). Versi untuk pendana tanpa alamat dan nama. Di Windows WeasyPrint butuh GTK, jadi lebih mudah lewat Docker.
- **Sinkron offline:** kirim foto dengan `offline=true` dan `client_id` (UUID dari aplikasi). Foto offline boleh sampai 7 hari dari waktu ambil dan ditandai `offline` agar terlihat oleh pemverifikasi. `client_id` yang sama tidak membuat duplikat saat dikirim ulang.

## Peran dan alur tambahan

Peran: `pemilik`, `pendana`, `pendamping`, `pemeriksa`. Alur lengkap per layar ada di `API.md`: login OTP dan kode wilayah, mode pendamping dan serah terima, permintaan pembaruan, pemeriksaan tukang (mengubah volume RAB), pencocokan lembaga, pengajuan, keputusan dan termin, pencatatan dana diterima, dan nota belanja. Aplikasi tidak memegang uang. Pengiriman SMS OTP belum tersambung ke gateway, jadi di luar produksi kode dikembalikan di respons (`dev_code`).

## Frontend

Frontend (Next.js di root repo) memakai backend ini lewat rewrite `/api/v1`. Set `NEXT_PUBLIC_USE_MOCK=false` dan `API_INTERNAL_URL=http://localhost:8080`. Layar yang sudah tersambung: masuk, OTP, kode wilayah, data rumah, foto (dengan antrean offline), saran AI, rencana, masuk lembaga, dan daftar berkas lembaga. Layar lain masih memakai data contoh; klien `src/lib/api.ts` tinggal ditambah fungsinya.

## Mesin indikasi

`TAPAK_ENGINE=simulasi` (default, bukan AI sungguhan, hasilnya acak) atau `clip` (zero-shot lokal; `pip install -r requirements-ml.txt`). Jika CLIP gagal dimuat, hasil diberi label `simulasi-fallback`.
Ukur akurasi pada foto berlabel sendiri dengan `benchmark/` (lihat README di sana). Tidak ada klaim akurasi sebelum itu dilakukan.

Data harga dan ambang di `data/` adalah contoh, belum dari AHSP atau survei toko resmi.
