# Tapak, layanan AI

FastAPI yang memanggil Gemini lewat **Vertex AI** (pola autentikasi sama dengan repo Ilmora: ADC atau Express Mode, lihat `.env.example`). Dipanggil backend lewat jaringan internal docker, tidak dibuka ke publik. Semua endpoint (kecuali `/health`) memeriksa header `X-Internal-Token` bila `TAPAK_AI_TOKEN` diisi.

| Endpoint | Fungsi | Memakai model? |
|---|---|---|
| `POST /v1/photo-quality` | kecerahan, ketajaman, resolusi, sidik jari dHash (deteksi foto ganda), EXIF waktu/lokasi | tidak (CPU) |
| `POST /v1/photo-assessment` | skor kerusakan per bagian (`atap/dinding/lantai/kamar_mandi`) + kotak lokasi | ya |
| `POST /v1/document-extraction` | baca `nota`, `bukti_transfer`, `surat_keterangan`, `status_tanah` ke skema, lalu validasi kode | ya |
| `POST /v1/before-after` | banding foto sebelum/sesudah: dHash + pertimbangan model, hanya menyarankan audit | sebagian |
| `GET /health`, `GET /metrics` | status; metrik Prometheus | - |

## Yang membuatnya layak produksi
- **Keluaran terstruktur** dengan skema yang divalidasi; jawaban di luar skema ditolak. Skema diuji kompatibel dengan SDK Gemini.
- **Keyakinan terkalibrasi dan jujur**: K sampel (`TAPAK_AI_SAMPLES`=3), skor = median, ketidaksepakatan menurunkan keyakinan dan menandai `perlu_tinjau`, lalu temperature scaling dari `config/kalibrasi.json`. Selama belum ada data berlabel versinya `belum-dikalibrasi` dan **tidak boleh ada klaim akurasi** (lihat `eval/README.md`).
- **Foto tak terbaca ditahan** (skor 0), sesuai aturan tampil produk: ≥0,75 konfirmasi, 0,50–0,74 pertanyaan, <0,50 ditahan dan dicek tukang. Ambangnya dipegang backend.
- **Manusia tetap memutuskan**: model tidak menyetujui tahap, kelayakan, atau pendanaan. Hasil janggal ditandai `perlu_tinjau`/`perlu_audit`.
- **Privasi (UU PDP)**: skema dokumen tidak meminta nama, NIK, rekening, atau alamat; **KTP ditolak** (diproses di infrastruktur sendiri, bukan dikirim ke model). Log tidak memuat gambar atau teks hasil baca. Untuk residensi data, pilih `GOOGLE_CLOUD_LOCATION` yang sesuai dan pastikan modelnya tersedia di sana.
- **Ketahanan**: timeout, retry berbackoff untuk 429/5xx, batas konkurensi, pemutus sirkuit; saat model mati, pemeriksaan non-model (kualitas, dHash) tetap jalan dan backend jatuh ke mesin simulasi.
- **Anti prompt-injection**: teks di dalam gambar diperlakukan sebagai data; keluaran dibatasi skema; hasil dokumen dicek ulang oleh kode.
- **Observabilitas**: log JSON dengan `x-request-id`, metrik latensi, token, dan jumlah hasil yang diserahkan ke peninjau. Prompt berversi (`versi_prompt`) dan versi kalibrasi ikut di setiap hasil.

## Dipakai backend
`TAPAK_AI_URL`, `TAPAK_AI_TOKEN` (compose root sudah mengisinya).
- `TAPAK_ENGINE=ai`: skor dan kotak temuan dari `/v1/photo-assessment`.
- Unggah foto: ketajaman diperiksa lewat `/v1/photo-quality` (gagal-terbuka).
- `POST /stages/{id}/receipt/scan`: usulan isi nota dari `/v1/document-extraction`.

## Menjalankan dan menguji
```bash
pip install -r requirements.txt
GOOGLE_CLOUD_PROJECT=... GOOGLE_APPLICATION_CREDENTIALS=... uvicorn app.main:app --port 8090
pytest          # memakai klien Gemini palsu, tidak memanggil Vertex
```

## Yang belum dan harus dilakukan sebelum pilot
1. Uji dengan kredensial Vertex AI sungguhan (belum pernah dijalankan terhadap Vertex dari repo ini).
2. Kumpulkan foto berlabel ahli sipil, jalankan `eval/`, kalibrasi, dan laporkan recall bahaya (target ≥0,90).
3. Ambang `TAPAK_MIN_SHARP`, `TAPAK_MIN_BRIGHT`, `TAPAK_HASH_*` perlu disetel pada foto HP sungguhan di lapangan.
4. DPIA sebelum mengirim dokumen warga ke model.
