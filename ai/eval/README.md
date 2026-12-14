# Evaluasi dan kalibrasi

Rencana validasi pilot (lihat lampiran I proposal): 100–150 foto berlabel awal, lalu ~600 foto dari 100 rumah, dibagi 60/20/20 **per rumah**,
dilabeli dua ahli sipil (kappa ≥ 0,75). Target: recall bahaya ≥ 0,90, kesepakatan kelayakan ≥ 0,80.

1. Siapkan `labels.jsonl` (lihat `run_eval.py`). **Jangan membuat label sendiri atau memakai foto contoh sebagai data uji**; label harus dari ahli sipil.
2. `python -m eval.run_eval data/validasi --keluar hasil_validasi.jsonl` (memanggil Vertex AI; berbayar).
3. `python -m eval.fit_temperature hasil_validasi.jsonl --tulis` memperbarui `config/kalibrasi.json` (T dan versinya).
4. Jalankan `eval.run_eval` pada data uji (yang belum dipakai kalibrasi) dan simpan laporannya sebagai bukti.

Sebelum langkah 2–4 dilakukan, versi kalibrasi tertulis `belum-dikalibrasi` dan **tidak boleh ada klaim akurasi**.
