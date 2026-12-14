// Gerbang keyakinan AI. Pemeriksaan struktur selalu dimenangkan manusia.
export type ConfidenceAction = "confirm" | "helper_review" | "engineer_review";

export function routeByConfidence(p: number, structural = false): ConfidenceAction {
  if (structural && p < 0.5) return "engineer_review";
  if (p >= 0.75) return "confirm";
  if (p >= 0.5) return "helper_review";
  return "engineer_review";
}

export const confidenceLabel: Record<ConfidenceAction, string> = {
  confirm: "AI mendeteksi. Ketuk untuk konfirmasi",
  helper_review: "Belum pasti. Mohon diverifikasi pendamping",
  engineer_review: "Hasil ditahan. Insinyur akan memeriksa",
};

export type Temuan = { bagian: string; label: string; keyakinan: number; struktur?: boolean };

// Skor tidak ditampilkan ke pemilik; hanya disimpan untuk audit.
// >= 0,75 "AI melihat"; 0,50-0,74 pertanyaan; di bawah 0,50 tidak ditampilkan (dicek tukang di lokasi).
export function pisahTemuan<T extends Temuan>(list: T[]) {
  const yakin: T[] = []; const tanya: T[] = []; const tersembunyi: T[] = [];
  for (const t of list) {
    const a = routeByConfidence(t.keyakinan, t.struktur);
    (a === "confirm" ? yakin : a === "helper_review" ? tanya : tersembunyi).push(t);
  }
  return { yakin, tanya, tersembunyi };
}
