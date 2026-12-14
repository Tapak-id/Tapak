import test from "node:test";
import assert from "node:assert/strict";
import { hitungRabTahap, luasAtapM2, lembarSeng, totalRab } from "./rab.ts";
import { statHarga } from "./harga.ts";
import { nilaiKriteria, susunUrutan, KONFIG_CONTOH } from "./aturan.ts";
import { bisaCair, bulanMenabung, kekurangan, programMenanggung } from "./dana.ts";
import { cekKualitas, rataTerang } from "./foto.ts";
import { pisahTemuan } from "../confidence.ts";
import type { TabelHarga, TahapTemplate } from "./types.ts";

const harga: TabelHarga = { versi: "uji", items: [
  { kode: "A", uraian: "Barang A", satuan: "buah", toko: [10, 30, 20] },
  { kode: "B", uraian: "Barang B", satuan: "m", toko: [100, 100, 100] },
] };
const tahap: TahapTemplate = { tahap: 1, nama: "Uji", kelompok: "keselamatan", baris: [
  { kode: "A", volBawah: 2, volAtas: 3 }, { kode: "B", volBawah: 1, volAtas: 1 },
] };

test("harga: min, max, rata dari beberapa toko", () => {
  assert.deepEqual(statHarga(harga.items[0]), { min: 10, max: 30, rata: 20 });
});

test("rab: batas bawah pakai termurah x volume minimum, atas pakai termahal x volume cadangan", () => {
  const r = hitungRabTahap(tahap, harga);
  assert.equal(r.bawah, 2 * 10 + 100);
  assert.equal(r.atas, 3 * 30 + 100);
});

test("rab: override volume dari catatan tukang, atas tidak boleh di bawah bawah", () => {
  const r = hitungRabTahap(tahap, harga, { A: { volBawah: 5, volAtas: 4 } });
  assert.equal(r.baris[0].volAtas, 5);
});

test("rab: kode harga yang tidak ada ditolak", () => {
  assert.throws(() => hitungRabTahap({ ...tahap, baris: [{ kode: "Z", volBawah: 1, volAtas: 1 }] }, harga));
});

test("rab: total gabungan", () => {
  const r = hitungRabTahap(tahap, harga);
  assert.deepEqual(totalRab([r, r]), { bawah: r.bawah * 2, atas: r.atas * 2 });
});

test("atap: luas dan lembar seng dari ukuran rumah", () => {
  const l = luasAtapM2(4, 4);
  assert.ok(l > 16);
  const s = lembarSeng(l);
  assert.ok(s.atas >= s.bawah);
});

test("kriteria: luas per penghuni memakai ambang konfigurasi", () => {
  const p = { penghuni: 5, panjangM: 6, lebarM: 5, lantai: 1, statusTanah: "", airMinum: "", airMandi: "", jamban: "" };
  const k = nilaiKriteria(p, { tandaRusak: [] }, [], KONFIG_CONTOH);
  assert.equal(k.find((x) => x.kode === "K2")!.hasil, "belum");
  const lega = nilaiKriteria({ ...p, penghuni: 2 }, { tandaRusak: [] }, [], KONFIG_CONTOH);
  assert.equal(lega.find((x) => x.kode === "K2")!.hasil, "memenuhi");
});

test("kriteria: sumber air tak dikenal berarti tidak jelas, bukan ditolak", () => {
  const p = { penghuni: 2, panjangM: 6, lebarM: 5, lantai: 1, statusTanah: "", airMinum: "air galon", airMandi: "", jamban: "numpang" };
  const k = nilaiKriteria(p, { tandaRusak: ["bocor"] }, ["seng"], KONFIG_CONTOH);
  assert.equal(k.find((x) => x.kode === "K3")!.hasil, "tidak jelas");
  assert.equal(k.find((x) => x.kode === "K1")!.hasil, "belum");
  assert.equal(k.find((x) => x.kode === "K4")!.hasil, "belum");
});

test("urutan: keselamatan, kesehatan, lalu kenyamanan", () => {
  const mk = (n: string, kelompok: TahapTemplate["kelompok"]) => ({ tahap: 0, nama: n, kelompok, baris: [] });
  const o = susunUrutan([mk("c", "kenyamanan"), mk("a", "keselamatan"), mk("b", "kesehatan")], KONFIG_CONTOH.urutan);
  assert.deepEqual(o.map((x) => x.nama), ["a", "b", "c"]);
  assert.deepEqual(o.map((x) => x.tahap), [1, 2, 3]);
});

test("dana: termin cair setelah tahap sebelumnya disetujui", () => {
  const t1 = { ke: 1, tahap: 1, nominal: 1, syarat: "langsung" as const };
  const t2 = { ke: 2, tahap: 2, nominal: 1, syarat: "tahap sebelumnya disetujui" as const };
  assert.equal(bisaCair(t1, []), true);
  assert.equal(bisaCair(t2, []), false);
  assert.equal(bisaCair(t2, [1]), true);
});

test("dana: kekurangan dan bulan menabung", () => {
  assert.equal(kekurangan(12, 10), 2);
  assert.equal(kekurangan(8, 10), 0);
  assert.equal(bulanMenabung(2_500_000, 250_000), 10);
  assert.equal(bulanMenabung(1, 0), Infinity);
});

test("foto: terlalu gelap ditolak, cukup terang lolos", () => {
  assert.equal(cekKualitas(rataTerang([10, 10, 10, 255, 10, 10, 10, 255])).lolos, false);
  assert.equal(cekKualitas(rataTerang([200, 200, 200, 255])).lolos, true);
});

test("AI: tiga pita keyakinan", () => {
  const r = pisahTemuan([
    { bagian: "a", label: "x", keyakinan: 0.91 },
    { bagian: "a", label: "y", keyakinan: 0.58 },
    { bagian: "a", label: "z", keyakinan: 0.41 },
  ]);
  assert.equal(r.yakin.length, 1); assert.equal(r.tanya.length, 1); assert.equal(r.tersembunyi.length, 1);
});

test("program: jenis pekerjaan lembaga cocok dengan nama tahap lewat sinonim", () => {
  assert.equal(programMenanggung("Atap", ["atap", "sanitasi"]), true);
  assert.equal(programMenanggung("Jamban", ["atap", "sanitasi"]), true);
  assert.equal(programMenanggung("Lantai dan dinding belakang", ["atap", "sanitasi"]), false);
});
