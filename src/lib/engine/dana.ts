// Pendanaan per tahap. Aplikasi hanya mencatat keputusan; pencairan lewat sistem keuangan lembaga.
export type Termin = { ke: number; tahap: number; nominal: number; syarat: "langsung" | "tahap sebelumnya disetujui" };

export function kekurangan(totalAtas: number, plafon: number) {
  return Math.max(0, totalAtas - plafon);
}

export function bulanMenabung(kebutuhan: number, perBulan: number) {
  if (perBulan <= 0) return Infinity;
  return Math.ceil(kebutuhan / perBulan);
}

export function bisaCair(t: Termin, tahapDisetujui: number[]) {
  return t.syarat === "langsung" || tahapDisetujui.includes(t.tahap - 1);
}

export function sisaPlafon(plafon: number, termin: Termin[]) {
  return plafon - termin.reduce((a, t) => a + t.nominal, 0);
}

export const formatBerkas = { versiBaru: (v: number) => v + 1 };

// Jenis pekerjaan program (kata lembaga) -> kata pada nama tahap. Diatur Tim, bisa ditambah.
export const SINONIM: Record<string, string[]> = {
  atap: ["atap"], sanitasi: ["jamban", "septik", "sanitasi"], jamban: ["jamban", "septik"],
  lantai: ["lantai"], dinding: ["dinding"], air: ["air"],
};

export function programMenanggung(namaTahap: string, pekerjaan: string[]) {
  const n = namaTahap.toLowerCase();
  return pekerjaan.some((p) => (SINONIM[p.toLowerCase()] ?? [p.toLowerCase()]).some((k) => n.includes(k)));
}
