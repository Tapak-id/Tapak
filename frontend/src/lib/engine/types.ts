export type Kelompok = "keselamatan" | "kesehatan" | "kenyamanan";

export type Harga = { kode: string; uraian: string; satuan: string; toko: number[] };
export type TabelHarga = { versi: string; items: Harga[] };

export type BarisTemplate = { kode: string; volBawah: number; volAtas: number; sumberDana?: string };
export type TahapTemplate = { tahap: number; nama: string; kelompok: Kelompok; baris: BarisTemplate[] };

export type BarisRab = {
  kode: string; uraian: string; satuan: string;
  volBawah: number; volAtas: number;
  hargaMin: number; hargaMax: number;
  jumlahBawah: number; jumlahAtas: number;
};
export type RabTahap = { tahap: number; nama: string; kelompok: Kelompok; baris: BarisRab[]; bawah: number; atas: number };

export type ProfilRumah = {
  penghuni: number; panjangM: number; lebarM: number; lantai: number;
  statusTanah: string; airMinum: string; airMandi: string; jamban: string;
};

export type HasilKriteria = "memenuhi" | "belum" | "tidak jelas";
export type Kriteria = { kode: "K1" | "K2" | "K3" | "K4"; nama: string; hasil: HasilKriteria; catatan?: string; masukRencana: boolean };
