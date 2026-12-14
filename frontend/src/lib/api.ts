// Klien API Tapak. Mode live aktif bila NEXT_PUBLIC_USE_MOCK=false; selain itu layar memakai data contoh.
const LIVE_ENV = process.env.NEXT_PUBLIC_USE_MOCK === "false";
export let LIVE = LIVE_ENV;
// Hanya dipakai hero landing: paksa data contoh selama tur tampil, lalu kembalikan.
export const setDemoMode = (on: boolean) => { LIVE = on ? false : LIVE_ENV; };

const BASE = "/api/v1";
const TOKEN = "tapak-token";
const HOME = "tapak-home-id";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* penyimpanan penuh */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* abaikan */ } },
};

export const token = () => store.get(TOKEN);
export const setToken = (t: string) => store.set(TOKEN, t);
export const signOut = () => { store.del(TOKEN); store.del(HOME); };
export const fotoUrl = (id: number) => `${BASE}/photos/${id}/file?token=${encodeURIComponent(token() ?? "")}`;
export const homeId = () => { const v = store.get(HOME); return v ? Number(v) : null; };
export const setHomeId = (id: number) => store.set(HOME, String(id));

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const t = token();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  let res: Response;
  try { res = await fetch(BASE + path, { ...init, headers }); }
  catch { throw new ApiError(0, "Tidak bisa menghubungi server. Cek koneksi lalu coba lagi."); }
  if (!res.ok) {
    let msg = "Terjadi kesalahan. Coba lagi.";
    try { const d = await res.json(); msg = typeof d.detail === "string" ? d.detail : msg; } catch { /* bukan JSON */ }
    throw new ApiError(res.status, msg);
  }
  const type = res.headers.get("content-type") ?? "";
  return (type.includes("json") ? res.json() : res.text()) as Promise<T>;
}

const json = (body: unknown) => ({ body: JSON.stringify(body) });
const post = <T,>(p: string, body?: unknown) => req<T>(p, { method: "POST", ...(body === undefined ? {} : json(body)) });
const put = <T,>(p: string, body: unknown) => req<T>(p, { method: "PUT", ...json(body) });

export type User = { id: number; name: string; email: string | null; role: "pemilik" | "pendana" | "pendamping" | "pemeriksa"; org: string | null };
export type Login = { token: string; user: User };
export type Kotak = { x: number; y: number; w: number; h: number };
export type Temuan = { bagian: string; label: string; struktur: boolean; keyakinan?: number; foto_id?: number | null; kotak?: Kotak | null };
export type Tahap = {
  id: number; order: number; name: string; group: "keselamatan" | "kesehatan" | "kenyamanan"; cost_low: number; cost_high: number;
  status: string; lines: { kode: string; uraian: string; satuan: string; vol_bawah: number; vol_atas: number }[]; wajib_cek_tukang: boolean;
};
export type HomeDetail = {
  id: number; code: string; rt_rw: string | null; photo_count: number; analysis_status: string; analysis_error: string | null;
  assessment: null | { temuan: { yakin: Temuan[]; tanya: Temuan[]; tersembunyi?: Temuan[] }; kriteria: { kode: string; nama: string; hasil: string }[]; perlu_cek_tukang: boolean };
  plan: null | { total_low: number; total_high: number; versi_harga: string; stages: Tahap[] };
};
export type Funder = { id: number; lembaga: string; program: string; jenis: string; plafon: number; pekerjaan: string[] };
export type Dana = {
  tabungan: { jenis: string; per_bulan: number; saldo: number; asumsi: boolean; funder_id: number | null; pilihan: Record<string, string> };
  tahap: { order: number; nama: string; bawah: number; atas: number; sumber: "lembaga" | "tabungan" }[];
  total_bawah: number; total_atas: number; kekurangan_program: number; butuh_tabungan: number; bulan_menabung: number | null; plafon: number;
};
export type FunderHome = { id: number; code: string; rt_rw: string | null; photo_count: number; total_low: number; total_high: number; pending_review: number };
export type Termin = { id: number; ke: number; tahap: number; nominal: number; syarat: string; status: string; siap: boolean; diterima: number | null; tanggal: string | null };
export type Application = {
  id: number; home_id: number; kode: string; rt_rw: string | null; lembaga: string; stage_orders: number[]; diminta_bawah: number; diminta_atas: number;
  bagikan: Record<string, boolean>; status: string; catatan: string | null; diajukan: string; diputuskan: string | null;
  kelengkapan?: { foto: boolean; rencana: boolean }; total_didanai: number | null; dasar: string | null; tahap_tidak_didanai: { tahap: number; alasan: string }[]; termin: Termin[];
};
export type Match = {
  funder_id: number; lembaga: string; program: string; jenis: string; plafon: number; tahap_ditanggung: number[]; tahap_tidak_ditanggung: number[];
  sisa_atas: number; bulan_menabung: number | null; perlu_cek: string[]; cocok: boolean;
};

export type ProfilePayload = {
  penghuni: number; panjang_m: number; lebar_m: number; lantai?: number; status_tanah: string;
  air_minum: string; air_mandi: string; jamban: string; material: string[]; tanda_rusak: string[];
};

const AIR: Record<string, string> = { Ledeng: "ledeng", "Air galon": "air kemasan", Sumur: "sumur", "Sumur tetangga": "sumur tetangga" };
export const airKeServer = (x: string) => AIR[x] ?? x.toLowerCase();

export const TANDA_AREA: Record<string, string> = { atap: "atap rusak", dinding: "dinding rusak", lantai: "lantai rusak", kamar_mandi: "jamban rusak" };

export function toPayload(p: { penghuni: number; panjang: number; lebar: number; bahanAtap: string; statusTanah: string; air: string; jamban: string }, tanda: string[]): ProfilePayload {
  const air = airKeServer(p.air);
  return { penghuni: p.penghuni, panjang_m: p.panjang, lebar_m: p.lebar, status_tanah: p.statusTanah, air_minum: air, air_mandi: air, jamban: p.jamban, material: [p.bahanAtap.toLowerCase()], tanda_rusak: tanda };
}

export type AiBanding = { tersedia?: boolean; putusan?: string; alasan?: string; catatan?: string; [k: string]: unknown };
export type AntreanTahap = {
  stage: Tahap; home_id: number; code: string; ai: AiBanding;
  photos: { id: number; kind: string; distance_m: number | null; location_ok: boolean; time_ok: boolean }[];
};
export type NotaBaca = { terbaca: boolean; toko_nama: string | null; tanggal: string | null; total_nota: number | null; peringatan: string[]; perlu_tinjau: boolean };
export type Dokumen = { id: number; jenis: string; hasil: { tersedia?: boolean; terbaca?: boolean; peringatan?: string[] }; perlu_tinjau: boolean };

export const KIND = ["depan", "atap", "dinding", "lantai", "dapur", "kamar_mandi"] as const;

export const api = {
  login: (email: string, password: string) => post<Login>("/auth/login", { email, password }),
  region: (kode: string) => post<{ kode: string; nama: string }>("/auth/region", { kode }),
  otpRequest: (phone: string, kode?: string) => post<{ sent: boolean; dev_code?: string }>("/auth/otp/request", { phone, ...(kode ? { kode } : {}) }),
  otpVerify: (phone: string, code: string) => post<Login>("/auth/otp/verify", { phone, code }),
  me: () => req<User>("/me"),

  createHome: (b: { label: string; address: string; lat: number; lng: number; accuracy_m: number; rt_rw?: string }) => post<{ id: number }>("/homes", b),
  putProfile: (id: number, p: ProfilePayload) => put(`/homes/${id}/profile`, p),
  home: (id: number) => req<HomeDetail>(`/homes/${id}`),
  homes: () => req<{ id: number }[]>("/homes"),
  analyze: (id: number) => post<HomeDetail | { analysis_status: string }>(`/homes/${id}/analyze`),
  uploadPhoto: (id: number, f: { kind: string; file: Blob; lat?: number; lng?: number; accuracyM?: number; takenAt: number; clientId: string; offline: boolean }) => {
    const fd = new FormData();
    fd.set("kind", f.kind); fd.set("file", f.file, "foto.jpg");
    if (f.lat !== undefined && f.lng !== undefined) { fd.set("lat", String(f.lat)); fd.set("lng", String(f.lng)); }
    if (f.accuracyM !== undefined) fd.set("accuracy_m", String(f.accuracyM));
    fd.set("taken_at", new Date(f.takenAt).toISOString()); fd.set("client_id", f.clientId); fd.set("offline", String(f.offline));
    return req<{ id: number; valid: boolean; location_ok: boolean; time_ok: boolean }>(`/homes/${id}/photos`, { method: "POST", body: fd });
  },

  funders: () => req<Funder[]>("/funders"),
  getDana: (id: number) => req<Dana>(`/homes/${id}/dana`),
  putDana: (id: number, b: { per_bulan: number; saldo?: number; funder_id: number | null; jenis?: string; asumsi?: boolean }) => put<Dana>(`/homes/${id}/dana`, { saldo: 0, jenis: "", asumsi: true, pilihan: {}, ...b }),
  matches: (id: number, tabungan: number) => req<Match[]>(`/homes/${id}/matches?tabungan_bulanan=${tabungan}`),
  apply: (id: number, b: { funder_id: number; stage_orders: number[]; bagikan: { kondisiFoto: boolean; rencana: boolean; tanahTabungan: boolean } }) => post<Application>(`/homes/${id}/applications`, b),
  homeApplications: (id: number) => req<Application[]>(`/homes/${id}/applications`),
  setStatus: (appId: number, status: string, note?: string) => post<Application>(`/funder/applications/${appId}/status`, { status, note }),
  decide: (appId: number, b: { termin: { tahap: number; nominal: number; syarat: "langsung" | "setelah_tahap_sebelumnya" }[]; tidak_didanai: { tahap: number; alasan: string }[]; dasar?: string; alasan_tolak?: string }) => post<Application>(`/funder/applications/${appId}/decision`, b),
  funderHomes: () => req<FunderHome[]>("/funder/homes"),
  funderApplications: () => req<Application[]>("/funder/applications"),
  notifications: (unread = false) => req<{ id: number; waktu: string; kanal: string; isi: string; dibaca: boolean }[]>(`/notifications${unread ? "?unread=true" : ""}`),
  versions: (id: number) => req<{ v: number; tanggal: string; pemicu: string; status: string }[]>(`/homes/${id}/versions`),

  stageAi: (stageId: number) => req<AiBanding>(`/stages/${stageId}/ai-check`),
  funderStages: () => req<AntreanTahap[]>("/funder/stages"),
  reviewStage: (stageId: number, b: { approve: boolean; note?: string; actual_cost?: number }) => post(`/stages/${stageId}/review`, b),
  stagePhoto: (stageId: number, f: { kind: "sebelum" | "sesudah"; file: Blob; lat?: number; lng?: number; accuracyM?: number }) => {
    const fd = new FormData();
    fd.set("kind", f.kind); fd.set("file", f.file, "foto.jpg"); fd.set("taken_at", new Date().toISOString());
    if (f.lat !== undefined && f.lng !== undefined) { fd.set("lat", String(f.lat)); fd.set("lng", String(f.lng)); }
    if (f.accuracyM !== undefined) fd.set("accuracy_m", String(f.accuracyM));
    return req<{ id: number; valid: boolean; location_ok: boolean; time_ok: boolean; distance_m: number | null }>(`/stages/${stageId}/photos`, { method: "POST", body: fd });
  },
  submitStage: (stageId: number) => post(`/stages/${stageId}/submit`),
  scanNota: (stageId: number, file: Blob) => { const fd = new FormData(); fd.set("file", file, "nota.jpg"); return req<NotaBaca>(`/stages/${stageId}/receipt/scan`, { method: "POST", body: fd }); },
  addNota: (stageId: number, toko: number, total: number, file: Blob) => {
    const fd = new FormData(); fd.set("toko", String(toko)); fd.set("total_nota", String(total)); fd.set("file", file, "nota.jpg");
    return req<{ cocok: boolean; selisih: number }>(`/stages/${stageId}/receipt`, { method: "POST", body: fd });
  },
  uploadDokumen: (id: number, jenis: string, file: Blob) => { const fd = new FormData(); fd.set("jenis", jenis); fd.set("file", file, "dokumen.jpg"); return req<Dokumen>(`/homes/${id}/documents`, { method: "POST", body: fd }); },
  dokumen: (id: number) => req<Dokumen[]>(`/homes/${id}/documents`),
};
