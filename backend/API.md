# Kontrak API v1

Basis: `/api/v1`. Dokumentasi interaktif otomatis di `/docs`. Auth: header `Authorization: Bearer <token>` dari login. Foto dikirim `multipart/form-data`.

Status: **Ada** = sudah dibuat dan dites. **Sebagian** = ada tapi belum cukup untuk layar itu. **Belum** = belum ada endpoint.

## Auth
| Layar | Endpoint |
|---|---|
| `masuk`, `lembaga/masuk` | `POST /auth/login` `{email,password}`; `POST /auth/register` |
| `kode` | `POST /auth/region {kode}` → `{kode,nama}` (format `BR-01-RT05`, 404 jika tidak dikenal) |
| `otp` | `POST /auth/otp/request {phone,kode?}` lalu `POST /auth/otp/verify {phone,code,name?}` → token. Kode 6 angka, berlaku 5 menit, maksimal 5 percobaan, minta ulang minimal 1 menit. Di luar produksi respons memuat `dev_code`; **pengiriman SMS sungguhan belum tersambung** |
| sesi | `GET /me` |

Peran: `pemilik`, `pendana`, `pendamping`, `pemeriksa` (tukang atau insinyur).

## Pemilik rumah
| Layar | Endpoint |
|---|---|
| `mulai`, `data` | `POST /homes`, `PUT /homes/{id}/profile` |
| `beranda`, `berkas` | `GET /homes`, `GET /homes/{id}` |
| `cek-lokasi`, `foto` | `POST /homes/{id}/photos` (form: `kind,lat,lng,accuracy_m,taken_at,file`, opsional `offline`, `client_id`) |
| `saran-ai`, `rencana`, `bandingkan` | `POST /homes/{id}/analyze` |
| `belanja` | `GET /stages/{id}/belanja` → total per toko (volume atas × harga tiap toko) |
| `nota` | `POST /stages/{id}/receipt` (form: `toko,total_nota,file`) → `penawaran, selisih, cocok`; `GET /stages/{id}/receipts` |
| `tahap/[n]`, `ajukan`, `kirim` | `POST /stages/{id}/photos`, `POST /stages/{id}/submit` |
| `lembaga-cocok` | `GET /homes/{id}/matches?tabungan_bulanan=` → tahap ditanggung, sisa, bulan menabung, `perlu_cek`. Program `kredit` yang butuh sertifikat disembunyikan bila tanah belum bersertifikat |
| `tambah-lembaga` | `GET /funders` |
| `ajukan`, `ditinjau`, `keputusan`, `belum-didanai` | `POST /homes/{id}/applications {funder_id,stage_orders,bagikan}` (berkas kondisi dan rencana wajib); `GET /homes/{id}/applications` (status, termin, `siap`) |
| `serah-terima` | `POST /disbursements/{id}/received` (form: `nominal,tanggal,file` bukti transfer). Ditolak 409 bila syarat termin belum terpenuhi. Aplikasi hanya mencatat |
| `izin`, `dilihat` | `POST /homes/{id}/consents`, `DELETE /consents/{id}`, `GET /homes/{id}/access-log` |
| `permintaan` | `GET /requests`, `POST /requests/{id}/answer {approve, ask_helper}` |
| `dokumen`, `pdf` | `GET /homes/{id}/berkas.pdf` |
| pendamping | `DELETE /homes/{id}/helper` mencabut akses pendamping |

## Pendamping
| Layar | Endpoint |
|---|---|
| `pendamping` | `GET /helper/homes` (status `Terdata` atau `Sudah dicek`) |
| `data` (mode pendamping) | `POST /helper/homes {owner_phone,owner_name,label,address,rt_rw,region_code,lat,lng,accuracy_m}` |
| persetujuan | `PUT /homes/{id}/data-consent` (wajib sebelum unggah foto di rumah yang dibantu) |
| `pendamping/foto`, `[id]` | endpoint foto, profil, dan analisis yang sama dengan pemilik |
| `pendamping/[id]/serahkan` | `POST /helper/homes/{id}/handover` → kirim kode masuk ke pemilik |
| `pendamping/cek` | `GET /helper/checks`, `POST /helper/checks/{id}/done` |

## Pemeriksa (tukang atau insinyur)
Pemilik memberi izin lewat `POST /homes/{id}/consents {funder_email}` dengan email pemeriksa.
- `GET /inspector/homes` rumah berizin, dengan `perlu_cek_tukang`.
- `POST /homes/{id}/inspections {stage_id?, inspector_name, inspector_role, pertanyaan[], perlu_ahli, catatan_dampak, rab_override}`. Boleh juga diisi pendamping. `rab_override` menghitung ulang biaya tahap yang belum dikerjakan.
- `GET /homes/{id}/inspections`

## Lembaga pendana
| Layar | Endpoint |
|---|---|
| `lembaga/berkas` | `GET /funder/homes`, `GET /homes/{id}` (tanpa alamat, nama, koordinat) |
| `lembaga/verifikasi` | `POST /stages/{id}/review` |
| `lembaga/program` | `PUT /funder/program {name,ceiling,covered_work,jenis,butuh_sertifikat}` |
| `lembaga/pengajuan` | `GET /funder/applications` (dengan `kelengkapan`), `POST /funder/applications/{id}/status {status: ditinjau\|perlu_kelengkapan, note}` |
| `lembaga/pendanaan` | `GET /funder/homes/{id}/coverage`, `POST /funder/applications/{id}/decision {termin[{tahap,nominal,syarat}], tidak_didanai[], dasar, alasan_tolak}`. Total tidak boleh melebihi plafon |
| `lembaga/permintaan` | `POST /funder/requests {home_id,minta}`, `GET /funder/requests` |
| `lembaga/akses` | `GET /funder/access-log` |
| `lembaga/laporan` | `GET /funder/report.csv` |

Syarat termin: `langsung`, atau `setelah_tahap_sebelumnya` (siap setelah tahap sebelumnya terverifikasi).

## Notifikasi, versi, dana, laporan, lembaga, wilayah
| Layar | Endpoint |
|---|---|
| notifikasi | `GET /notifications?unread=`, `POST /notifications/{id}/read`, `POST /notifications/read-all`. Dibuat otomatis saat izin, pengajuan, keputusan, verifikasi tahap, permintaan pembaruan, dan serah terima. Kanal `SMS` baru berupa antrean, belum terkirim ke gateway |
| `riwayat` | `GET /homes/{id}/versions`, `GET /homes/{id}/versions/{v}`, `POST /homes/{id}/versions {pemicu}` ("Tambah versi baru"). Versi dibuat otomatis saat analisis dan saat tahap disetujui. Lembaga hanya melihat versi terbaru |
| `dana` | `PUT /homes/{id}/dana {jenis,per_bulan,saldo,asumsi,funder_id,pilihan}`, `GET /homes/{id}/dana` → sumber per tahap, kekurangan, butuh tabungan, bulan menabung |
| `lembaga/laporan` | `GET /funder/reports/program` (ringkasan dan baris), `.csv`, `.pdf` |
| `lembaga/laporan/[id]` | `GET /funder/reports/homes/{id}`; `POST /funder/applications/{id}/survey {done}` menandai disurvei |
| `lembaga/pengaturan` | `GET /funder/org`, `PUT /funder/org/settings`, `POST /funder/org/invite {email,name,peran: admin\|peninjau}`, `POST /auth/invite/accept {token,password}`, `DELETE /funder/org/members/{id}`. Pengaturan, program, undangan, dan keputusan pendanaan khusus admin |
| wilayah | `POST /regions {kelurahan: 2 huruf, rw, rt, nama}` → kode `XX-RW-RTnn`, `GET /regions`, `GET /regions/{kode}/qr.svg` |

Staf lembaga satu organisasi berbagi data (izin, program, pengajuan) lewat identitas organisasi.

## Saran AI: penanda lokasi
`assessment.temuan.yakin|tanya[]` memuat `foto_id` dan `kotak {x,y,w,h}` (pecahan 0-1 dari lebar dan tinggi foto, perkiraan lokasi). Mesin `clip` menilai 9 jendela foto dan memilih yang paling mirip kerusakan; mesin `simulasi` memberi kotak tetap per foto. Ini perkiraan, bukan deteksi objek. Foto diambil lewat `GET /photos/{foto_id}/file?token=...`.

`GET /funders` memuat `plafon` dan `pekerjaan` program. Program contoh disiapkan untuk `pendana@tapak.id`.

## Mode worker
Dengan `TAPAK_WORKER=celery`, `POST /homes/{id}/analyze` menjawab `202 {"analysis_status":"diproses"}`. Polling `GET /homes/{id}` sampai `analysis_status` = `selesai` (atau `gagal` dengan `analysis_error`).

## Umum
- `GET /config/aturan` → versi aturan, ambang, urutan prioritas, versi harga. Frontend boleh memakainya agar aturan tidak ganda.
- `GET /photos/{id}/file?token=...` mengambil foto, hanya untuk pemilik atau lembaga dengan izin aktif.

## Aturan yang dijaga server
- Skor keyakinan **tidak** dikirim ke pemilik, hanya ke lembaga.
- Tahap N hanya bisa dimulai setelah tahap sebelumnya `terverifikasi`.
- Status tahap: `belum → dikerjakan → diajukan → terverifikasi | ditolak`.
- Lokasi: jarak + akurasi GPS kedua foto ≤ 50 m. Waktu foto maksimal 10 menit dan tidak boleh dari masa depan (toleransi 60 detik).
- Kesalahan memakai `{"detail": "pesan"}`; kode umum 400, 401, 403, 404, 409, 422.

## Menyambung frontend
Frontend memakai `NEXT_PUBLIC_USE_MOCK=true`. Untuk menyambung, buat satu lapisan `api.ts` yang menukar mock dengan `fetch` ke endpoint di atas, dimulai dari login, `GET /homes/{id}`, lalu foto dan analisis. Set `CORS_ORIGINS` di backend sesuai alamat frontend.
