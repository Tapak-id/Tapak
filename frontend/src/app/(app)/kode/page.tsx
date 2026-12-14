"use client";
import { ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Screen } from "@/components/mobile";
import { api, ApiError, LIVE } from "@/lib/api";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const [kode, setKode] = useState("");
  const router = useRouter();
  const { set } = useJourney();
  const [err, setErr] = useState("");
  const ok = /^[A-Z]{2}-\d{2}-[A-Z]{2}\d{2}$/.test(kode.trim().toUpperCase());
  return (
    <Screen title="Masuk dengan kode wilayah" back="/masuk"
      actions={<button className="btn" disabled={!ok} onClick={async () => {
        const k = kode.trim().toUpperCase();
        if (!LIVE) return router.push("/otp");
        setErr("");
        try { await api.region(k); set({ kodeWilayah: k }); router.push("/masuk"); }
        catch (e) { setErr(e instanceof ApiError ? e.message : "Gagal memeriksa kode."); }
      }}>Lanjut</button>}>
      <p className="t-sec m-0">Kode ada di QR yang dibagikan RT atau pendamping.</p>
      <label className="card flex items-center justify-between px-[18px] py-3">
        <span className="t-head">Kode wilayah</span>
        <input className="w-36 border-0 bg-transparent text-right font-semibold uppercase outline-none" placeholder="BR-01-RT05" aria-label="Kode wilayah" value={kode} onChange={(e) => setKode(e.target.value)} />
      </label>
      <div className="flex items-center gap-3">
        <button type="button" className="card flex h-28 w-28 flex-col items-center justify-center gap-1 text-sm font-semibold" onClick={() => alert("Pemindai QR akan aktif saat kamera diizinkan.")}>
          <ScanLine size={32} aria-hidden />Pindai QR
        </button>
        <p className="t-sec m-0">Arahkan kamera ke QR dari RT.</p>
        {err && <p role="alert" className="t-sec m-0">{err}</p>}
      </div>
    </Screen>
  );
}
