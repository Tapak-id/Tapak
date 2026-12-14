// Data demo untuk layar sebelum backend siap. Semua angka dihitung mesin dari tabel harga dan template,
// jadi mengganti tabel di src/mock langsung mengubah hasil. Data fiktif.
import hargaJson from "../mock/harga.json";
import templateJson from "../mock/rab-template.json";
import hasilAi from "../mock/hasil-ai.json";
import profil from "../mock/profil-rumah.json";
import tukang from "../mock/tukang.json";
import programJson from "../mock/program.json";
import { KONFIG_CONTOH, susunUrutan } from "./engine/aturan.ts";
import { hitungRabTahap, lembarSeng, luasAtapM2, totalRab } from "./engine/rab.ts";
import type { Kelompok, ProfilRumah, TabelHarga, TahapTemplate } from "./engine/types.ts";

export const tabelHarga = hargaJson as TabelHarga;

const kelompokPerTahap: Kelompok[] = ["keselamatan", "kesehatan", "kenyamanan"];
const template: TahapTemplate[] = (templateJson as { tahap: number; nama: string; baris: TahapTemplate["baris"] }[])
  .map((t, i) => ({ ...t, kelompok: kelompokPerTahap[i] ?? "kenyamanan" }));

export const profilRumah: ProfilRumah = {
  penghuni: profil.penghuni,
  panjangM: profil.ukuran_rumah_m.panjang,
  lebarM: profil.ukuran_rumah_m.lebar,
  lantai: profil.jumlah_lantai,
  statusTanah: profil.status_tanah,
  airMinum: profil.sumber_air.minum,
  airMandi: profil.sumber_air.mandi_cuci,
  jamban: profil.jamban,
};

export const luasAtap = luasAtapM2(profilRumah.panjangM, profilRumah.lebarM);
const seng = lembarSeng(luasAtap);

// Volume yang bergantung pada rumah: seng dari luas atap, usuk dari catatan tukang.
const ganti = Number(/\d+/.exec(tukang.pertanyaan[1].jawaban)?.[0] ?? 0);
export const override = {
  M01: { volBawah: seng.bawah, volAtas: seng.atas },
  M03: { volBawah: ganti + 2, volAtas: ganti + 4 },
};

export const urutan = susunUrutan(template, KONFIG_CONTOH.urutan);
export const rab = urutan.map((t) => hitungRabTahap(t, tabelHarga, t.tahap === 1 ? override : {}));
export const rabTotal = totalRab(rab);

export const program = {
  id: programJson.id_program,
  nama: programJson.nama_program,
  lembaga: "Lembaga Z",
  kuota: programJson.kuota_rumah,
  plafon: programJson.plafon_per_rumah_rp,
  pekerjaan: programJson.pekerjaan_ditanggung,
  sampelPersen: programJson.sampel_survei_persen,
};

export type Temuan = { id: string; foto: string; bagian: string; label: string; keyakinan: number; struktur: boolean };
const semuaTemuan: Temuan[] = (hasilAi.hasil as { foto: string; kualitas: string; temuan?: { bagian: string; label: string; keyakinan: number }[] }[])
  .filter((f) => f.kualitas === "lolos")
  .flatMap((f) => (f.temuan ?? []).map((t, i) => ({
    id: `${f.foto}-${i}`, foto: f.foto, bagian: t.bagian, label: t.label, keyakinan: t.keyakinan,
    struktur: t.bagian === "rangka",
  })));
// Label yang sama dari beberapa foto dipakai sekali, dengan keyakinan tertinggi.
export const temuanAi: Temuan[] = [...semuaTemuan.reduce((m, t) => {
  const k = `${t.bagian}|${t.label}`; const a = m.get(k);
  if (!a || t.keyakinan > a.keyakinan) m.set(k, t);
  return m;
}, new Map<string, Temuan>()).values()];

export type Berkas = {
  id: string; nama: string; kode: string; wilayah: string; status: "Perlu kelengkapan" | "Siap diputuskan" | "Didanai";
  bahanAtap: string; dokumenTanah: string; foto: number; diminta: number;
};
export const daftarBerkas: Berkas[] = [
  { id: "a", nama: "Rumah-A", kode: "BR-0142", wilayah: "RT 05", status: "Perlu kelengkapan", bahanAtap: "Seng", dokumenTanah: "Girik", foto: 6, diminta: 12_000_000 },
  { id: "b", nama: "Rumah-B", kode: "BR-0138", wilayah: "RT 02", status: "Siap diputuskan", bahanAtap: "Genteng", dokumenTanah: "SHM", foto: 6, diminta: 6_000_000 },
  { id: "c", nama: "Rumah-C", kode: "BR-0131", wilayah: "RT 07", status: "Siap diputuskan", bahanAtap: "Seng", dokumenTanah: "AJB", foto: 6, diminta: 8_500_000 },
  { id: "d", nama: "Rumah-D", kode: "BR-0127", wilayah: "RT 03", status: "Didanai", bahanAtap: "Seng", dokumenTanah: "Girik", foto: 6, diminta: 6_500_000 },
  { id: "e", nama: "Rumah-E", kode: "BR-0119", wilayah: "RT 01", status: "Didanai", bahanAtap: "Seng", dokumenTanah: "Girik", foto: 6, diminta: 7_800_000 },
];

import penetapanJson from "../mock/penetapan.json";
import izinJson from "../mock/izin.json";
import versiJson from "../mock/riwayat-versi.json";
import type { Termin } from "./engine/dana.ts";

export const penetapan = {
  tanggal: "8 Des 2026",
  nominal: penetapanJson.nominal_rp,
  termin: penetapanJson.termin.map((t) => ({ ke: t.ke, tahap: t.tahap, nominal: t.nominal_rp, syarat: t.syarat === "langsung" ? "langsung" : "tahap sebelumnya disetujui" }) as Termin),
  tidakDidanai: penetapanJson.tahap_tidak_didanai,
};
export const izin = { lembaga: izinJson.diberikan_kepada, berlakuSampai: izinJson.berlaku_sampai, enamBulan: true };
export const versi = (versiJson.versi as { v: number; tanggal: string; pemicu: string; status: string }[]);
export const tokoContoh = [
  { nama: "Toko 1", total: 3_728_000 }, { nama: "Toko 2", total: 3_703_000 }, { nama: "Toko 3", total: 4_450_000 },
];
