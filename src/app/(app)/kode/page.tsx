"use client";
import { ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Screen } from "@/components/mobile";

export default function Page() {
  const [kode, setKode] = useState("");
  const router = useRouter();
  const ok = /^[A-Z]{2}-\d{2}-[A-Z]{2}\d{2}$/.test(kode.trim().toUpperCase());
  return (
    <Screen title="Masuk dengan kode wilayah" back="/masuk"
      actions={<button className="btn" disabled={!ok} onClick={() => router.push("/otp")}>Lanjut</button>}>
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
      </div>
    </Screen>
  );
}
