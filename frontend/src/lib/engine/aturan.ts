import type { HasilKriteria, Kelompok, Kriteria, ProfilRumah, TahapTemplate } from "./types.ts";

// Konfigurasi aturan. Nilai di sini diisi Tim dan ditinjau penasihat teknis; bukan angka tetap produk.
export type KonfigAturan = {
  versi: string;
  luasMinPerPenghuniM2: number;
  airLayak: string[];
  jambanLayak: string[];
  materialLayak: string[];
  urutan: Kelompok[];
};

export const KONFIG_CONTOH: KonfigAturan = {
  versi: "aturan-contoh",
  luasMinPerPenghuniM2: 7.2,
  airLayak: ["ledeng", "sumur bor", "air kemasan", "mata air terlindung"],
  jambanLayak: ["leher angsa + septik"],
  materialLayak: ["beton", "bata", "genteng", "seng", "kayu kelas kuat"],
  urutan: ["keselamatan", "kesehatan", "kenyamanan"],
};

export type Kondisi = { tandaRusak: string[] };

const norm = (s: string) => s.trim().toLowerCase();

export function nilaiKriteria(p: ProfilRumah, kondisi: Kondisi, material: string[], k: KonfigAturan): Kriteria[] {
  const luas = p.panjangM * p.lebarM * p.lantai;
  const perOrang = p.penghuni > 0 ? luas / p.penghuni : 0;

  const ketahanan: HasilKriteria = !material.length ? "tidak jelas"
    : material.every((m) => k.materialLayak.includes(norm(m))) && !kondisi.tandaRusak.length ? "memenuhi" : "belum";
  const air = (s: string): HasilKriteria => (!s ? "tidak jelas" : k.airLayak.includes(norm(s)) ? "memenuhi" : "tidak jelas");
  const airMinum = air(p.airMinum);
  const sanitasi: HasilKriteria = k.jambanLayak.includes(norm(p.jamban)) ? "memenuhi" : "belum";

  return [
    { kode: "K1", nama: "Ketahanan bangunan", hasil: ketahanan, masukRencana: ketahanan === "belum" },
    { kode: "K2", nama: "Luas per penghuni", hasil: perOrang >= k.luasMinPerPenghuniM2 ? "memenuhi" : "belum", catatan: `${perOrang.toFixed(1)} m² per orang`, masukRencana: false },
    { kode: "K3", nama: "Air minum layak", hasil: airMinum, masukRencana: false, catatan: airMinum === "tidak jelas" ? "dicek pendamping" : undefined },
    { kode: "K4", nama: "Sanitasi layak", hasil: sanitasi, masukRencana: sanitasi === "belum" },
  ];
}

// Luas per penghuni tidak bisa diselesaikan lewat perbaikan bertahap, jadi tidak masuk rencana.
export function susunUrutan(tahap: TahapTemplate[], urutan: Kelompok[]) {
  return [...tahap].sort((a, b) => urutan.indexOf(a.kelompok) - urutan.indexOf(b.kelompok)).map((t, i) => ({ ...t, tahap: i + 1 }));
}
