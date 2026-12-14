import type { Household, House, Program } from "./types";

// Kasus simulasi BR-0412: rumah 6x5 m, atap seng 39 m2 (sesuai deck)
export const house: House = {
  id: "BR-0412",
  ownerAlias: "Keluarga Bu L.",
  area: "RT contoh, Jakarta Selatan",
  sizeM2: 30,
  tenure: "Menunggu surat keterangan lurah",
  stages: [
    {
      key: "safety",
      order: 1,
      title: "Keselamatan: atap & rangka",
      standard: "UU 28/2002",
      description: "Bongkar atap lama, pasang galvalum 0,30 mm (39 m², 36–39 lembar), nok, dan akses aman.",
      costIdr: 6_296_655,
      status: "planned",
    },
    {
      key: "health",
      order: 2,
      title: "Kesehatan: toilet & septik",
      standard: "SNI 03-2398 / WHO",
      description: "Toilet jongkok, bio-septik, dan pipa PVC 4 inci.",
      costIdr: 4_196_880,
      status: "planned",
    },
    {
      key: "comfort",
      order: 3,
      title: "Kenyamanan: lantai & ventilasi",
      standard: "Kepmen 403/2002",
      description: "Lantai semen dan lubang angin silang untuk menekan kelembapan (min. 7,2 m² per orang).",
      costIdr: 2_997_000,
      status: "planned",
    },
  ],
  findings: [
    { id: "f1", label: "Atap seng bocor dan berkarat", stage: "safety", confidence: 0.91, structural: false },
    { id: "f2", label: "Rangka atap kemungkinan lapuk", stage: "safety", confidence: 0.46, structural: true },
    { id: "f3", label: "Dinding lembap di dekat lantai", stage: "comfort", confidence: 0.64, structural: false },
    { id: "f4", label: "Toilet tanpa septik", stage: "health", confidence: 0.82, structural: false },
  ],
  consents: [
    { funder: "Program CSR contoh", grantedAt: "2026-12-01", expiresAt: "2027-06-01", revoked: false },
  ],
  history: [
    { id: "h1", at: "2026-12-01", title: "Catatan awal dibuat", detail: "6 foto terverifikasi, luas 30 m²", actor: "Pendamping RT" },
    { id: "h2", at: "2026-12-02", title: "Penilaian AI ditinjau", detail: "4 temuan, 1 diteruskan ke insinyur", actor: "Insinyur sipil" },
    { id: "h3", at: "2026-12-03", title: "Estimasi biaya per tahap", detail: "Total Rp13.490.535 (Tahap 1: Rp6.296.655)", actor: "Sistem" },
  ],
};

export const households: Household[] = [
  { id: "BR-0412", alias: "Keluarga Bu L.", area: "RT 04 / RW 02", priority: "tinggi", recordComplete: true, tenureCleared: true, stage1CostIdr: 6_296_655, totalCostIdr: 13_490_535 },
  { id: "BR-0413", alias: "Keluarga Pak S.", area: "RT 04 / RW 02", priority: "sedang", recordComplete: true, tenureCleared: true, stage1CostIdr: 5_840_200, totalCostIdr: 12_104_000 },
  { id: "BR-0414", alias: "Keluarga Bu N.", area: "RT 05 / RW 02", priority: "tinggi", recordComplete: false, tenureCleared: true, stage1CostIdr: 6_910_000, totalCostIdr: 14_220_000 },
  { id: "BR-0415", alias: "Keluarga Pak R.", area: "RT 05 / RW 02", priority: "rendah", recordComplete: true, tenureCleared: false, stage1CostIdr: 4_990_000, totalCostIdr: 10_870_000 },
];

export const programs: Program[] = [
  {
    id: "P-01",
    name: "Atap Aman Musim Hujan",
    funder: "Program CSR contoh",
    budgetIdr: 150_000_000,
    usedIdr: 31_483_275,
    criteria: ["Pemilik rumah, bukan penyewa", "Status tanah bukan sengketa", "Tahap 1 (atap) diprioritaskan"],
  },
];
