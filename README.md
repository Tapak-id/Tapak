# TAPAK, frontend

Aplikasi web untuk perbaikan rumah bertahap: pemilik rumah, pendamping, dan lembaga pendana.
Domain produksi: **trytapak.com**. Bagian dari microservice: frontend (repo ini, Next.js), backend (Go), dan AI (Python).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # tes mesin hitung
npm run lint && npm run typecheck && npm run build
```

Tanpa backend, aplikasi memakai data demo (`NEXT_PUBLIC_USE_MOCK=true`). Salin `.env.example` ke `.env` untuk mengubah.

## Docker

```bash
docker compose up -d --build
```

Image memakai build standalone Next.js dan user non-root. Alamat backend dan AI (`API_INTERNAL_URL`, `AI_INTERNAL_URL`) dibaca **saat build** karena dipakai rewrite `/api/v1/*`, jadi berikan sebagai build arg. Semua service bergabung lewat jaringan docker `tapak`. Reverse proxy (TLS untuk trytapak.com) berada di luar repo ini.

## Struktur

| Folder | Isi |
|---|---|
| `src/app/(app)` | Layar HP pemilik rumah dan pendamping (390 px) |
| `src/app/lembaga` | Dashboard desktop lembaga |
| `src/components` | Komponen desain (maskot, layar HP, shell desktop, foto) |
| `src/lib/engine` | Mesin hitung: harga, RAB rentang, kriteria, urutan prioritas, dana, kualitas foto |
| `src/lib/geo.ts`, `confidence.ts` | Cek lokasi foto 50 m, aturan tampil keyakinan AI |
| `src/mock` | Data demo (fiktif) sampai backend siap |

## Prinsip yang dipakai kode

- Angka tidak ditulis tetap di kode. Harga satuan, volume, plafon, ambang, dan jenis pekerjaan berasal dari tabel yang diisi Tim dan Lembaga.
- Rentang biaya: batas bawah = harga termurah x volume minimum; batas atas = harga termahal x volume dengan cadangan.
- Keyakinan AI: 0,75 ke atas tampil "AI melihat"; 0,50–0,74 tampil sebagai pertanyaan; di bawah 0,50 tidak ditampilkan dan dicek tukang di lokasi. Skor tidak ditampilkan ke pemilik.
- Foto dengan rata-rata kecerahan di bawah 60 dari 255 ditolak di perangkat.
- Foto sesudah harus dalam 50 m dari foto awal (jarak + akurasi GPS kedua foto). Di luar itu masuk tinjauan verifikator.
- Aplikasi tidak memegang uang dan tidak membuat skor kredit. Berkas adalah dokumentasi, bukan keputusan layak atau tidak.
