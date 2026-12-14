import type { Harga, TabelHarga } from "./types.ts";

export function statHarga(h: Harga) {
  const v = h.toko.filter((x) => Number.isFinite(x));
  if (!v.length) throw new Error(`Harga ${h.kode} belum diisi`);
  return { min: Math.min(...v), max: Math.max(...v), rata: v.reduce((a, b) => a + b, 0) / v.length };
}

export function cariHarga(t: TabelHarga, kode: string): Harga {
  const h = t.items.find((i) => i.kode === kode);
  if (!h) throw new Error(`Kode harga tidak ada di ${t.versi}: ${kode}`);
  return h;
}
