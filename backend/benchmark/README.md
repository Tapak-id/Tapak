# Benchmark indikasi

Susun foto berlabel manual, idealnya dilabeli dua orang lalu disepakati:

```
dataset/
  atap/rusak/*.jpg      atap/baik/*.jpg
  dinding/rusak/*.jpg   dinding/baik/*.jpg
  lantai/rusak/*.jpg    lantai/baik/*.jpg
  kamar_mandi/rusak/*.jpg  kamar_mandi/baik/*.jpg
```

Jalankan dari folder `backend`:

```
pip install -r requirements-ml.txt
python benchmark/run.py dataset --engine clip --out hasil-clip.json
python benchmark/run.py dataset --engine simulasi
```

Mesin `simulasi` adalah pembanding dasar: hasilnya acak dan harus kalah dari `clip`. Laporan berisi akurasi, presisi, recall, confusion matrix per area, serta `klaim_rusak`: porsi foto yang tidak menghasilkan klaim (keyakinan di bawah 0,50, ditahan), dan seberapa sering klaim di tingkat "yakin" (≥0,75) dan "tanya" (0,50–0,74) benar. Ambang dibaca dari `data/konfig.json`.
