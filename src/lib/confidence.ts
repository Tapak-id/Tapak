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
