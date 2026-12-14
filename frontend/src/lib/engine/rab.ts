import { cariHarga, statHarga } from "./harga.ts";
import type { RabTahap, TabelHarga, TahapTemplate } from "./types.ts";

export type Override = { volBawah?: number; volAtas?: number };

// Batas bawah = harga termurah x volume minimum. Batas atas = harga termahal x volume dengan cadangan.
export function hitungRabTahap(t: TahapTemplate, harga: TabelHarga, override: Record<string, Override> = {}): RabTahap {
  const baris = t.baris.map((b) => {
    const h = cariHarga(harga, b.kode);
    const s = statHarga(h);
    const o = override[b.kode] ?? {};
    const volBawah = o.volBawah ?? b.volBawah;
    const volAtas = Math.max(o.volAtas ?? b.volAtas, volBawah);
    return {
      kode: b.kode, uraian: h.uraian, satuan: h.satuan, volBawah, volAtas,
      hargaMin: s.min, hargaMax: s.max,
      jumlahBawah: Math.round(volBawah * s.min), jumlahAtas: Math.round(volAtas * s.max),
    };
  });
  return {
    tahap: t.tahap, nama: t.nama, kelompok: t.kelompok, baris,
    bawah: baris.reduce((a, b) => a + b.jumlahBawah, 0),
    atas: baris.reduce((a, b) => a + b.jumlahAtas, 0),
  };
}

// Luas atap dari ukuran rumah: (p + 2 x tritisan) x (l + 2 x tritisan) x faktor kemiringan.
export function luasAtapM2(panjang: number, lebar: number, tritisan = 0.3, kemiringan = 1.06) {
  return (panjang + 2 * tritisan) * (lebar + 2 * tritisan) * kemiringan;
}

export function lembarSeng(luasM2: number, efektifPerLembar = 1.1, cadangan = 0.08) {
  const bawah = Math.ceil(luasM2 / efektifPerLembar);
  return { bawah, atas: Math.ceil(bawah * (1 + cadangan)) };
}

export function totalRab(tahap: RabTahap[]) {
  return { bawah: tahap.reduce((a, t) => a + t.bawah, 0), atas: tahap.reduce((a, t) => a + t.atas, 0) };
}
