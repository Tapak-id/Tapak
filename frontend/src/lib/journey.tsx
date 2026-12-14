"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { profilRumah } from "./demo.ts";

// Progres pemilik di perangkat. Saat backend siap, isi ini dikirim ke API; bentuk datanya tetap.
export type Journey = {
  telepon: string;
  kodeWilayah: string;
  izin: { lokasiFoto: boolean; saranAi: boolean; penelitian: boolean };
  profil: { penghuni: number; ukuran: number; panjang: number; lebar: number; bahanAtap: string; statusTanah: string; air: string; jamban: string };
  foto: Record<string, { lolos: boolean; terang: number }>;
  jawabanAi: Record<string, "ya" | "ubah" | "manual">;
  tabunganPerBulan: number;
  lembagaId: number | null;
  lembagaNama: string;
  tahapDiajukan: number[];
  bagikan: { kondisiFoto: boolean; rencana: boolean; tanahTabungan: boolean };
  toko: number;
  totalNota: number;
  upahTukang: number;
  sesudah: Record<string, { jarakM: number; lolos: boolean }>;
};

const awal: Journey = {
  telepon: "",
  kodeWilayah: "",
  izin: { lokasiFoto: true, saranAi: true, penelitian: false },
  profil: { penghuni: profilRumah.penghuni, ukuran: profilRumah.panjangM * profilRumah.lebarM, panjang: profilRumah.panjangM, lebar: profilRumah.lebarM, bahanAtap: "Seng", statusTanah: "Warisan (girik)", air: "Sumur", jamban: "Belum ada tangki" },
  foto: {}, jawabanAi: {}, tabunganPerBulan: 250_000, lembagaId: null, lembagaNama: "", tahapDiajukan: [],
  bagikan: { kondisiFoto: true, rencana: true, tanahTabungan: true },
  toko: 2, totalNota: 0, upahTukang: 0, sesudah: {},
};

const Ctx = createContext<{ j: Journey; set: (p: Partial<Journey>) => void; reset: () => void } | null>(null);
const KEY = "tapak-journey-v1";

export function JourneyProvider({ children, persist = true }: { children: ReactNode; persist?: boolean }) {
  const [j, setJ] = useState<Journey>(awal);
  useEffect(() => {
    if (!persist) return;
    try { const raw = localStorage.getItem(KEY); if (raw) { const t = JSON.parse(raw); setJ({ ...awal, ...t, profil: { ...awal.profil, ...t.profil } }); } } catch { /* abaikan */ }
  }, [persist]);
  const set = useCallback((p: Partial<Journey>) => setJ((s) => {
    const n = { ...s, ...p };
    if (persist) try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* penyimpanan penuh */ }
    return n;
  }), [persist]);
  const reset = useCallback(() => { if (persist) localStorage.removeItem(KEY); setJ(awal); }, [persist]);
  const v = useMemo(() => ({ j, set, reset }), [j, set, reset]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useJourney() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useJourney harus di dalam JourneyProvider");
  return c;
}
