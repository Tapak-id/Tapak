"use client";
import { Camera, Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { ambilTahap, posisi } from "@/lib/stage";

type Hasil = { valid: boolean; distance_m: number | null; location_ok: boolean; time_ok: boolean };

/** Foto sebelum dan sesudah satu tahap, dikirim ke server. Server yang memeriksa lokasi, waktu, ketajaman, dan foto ganda. */
export function FotoTahap({ order }: { order: number }) {
  const [stageId, setStageId] = useState<number | null>(null);
  const [hasil, setHasil] = useState<Partial<Record<"sebelum" | "sesudah", Hasil>>>({});
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const aktif = useRef<"sebelum" | "sesudah">("sebelum");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { ambilTahap(order).then((t) => setStageId(t?.id ?? null)).catch(() => setPesan("Rencana belum bisa dimuat.")); }, [order]);

  async function kirim(file?: File) {
    if (!file || !stageId) return;
    const kind = aktif.current;
    setSibuk(true); setPesan("");
    try {
      const p = await posisi();
      const r = await api.stagePhoto(stageId, { kind, file, ...p });
      setHasil((h) => ({ ...h, [kind]: r }));
      if (!r.valid) setPesan(!r.location_ok ? "Foto belum lolos cek lokasi. Ambil di tempat yang sama dengan foto awal." : "Foto belum lolos cek waktu. Ambil ulang foto.");
    } catch (e) { setPesan(e instanceof ApiError ? e.message : "Foto gagal dikirim."); }
    finally { setSibuk(false); }
  }

  const mulai = (k: "sebelum" | "sesudah") => { aktif.current = k; input.current?.click(); };
  return (
    <div className="flex flex-col gap-3">
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { kirim(e.target.files?.[0]); e.target.value = ""; }} />
      {(["sebelum", "sesudah"] as const).map((k) => {
        const r = hasil[k];
        return (
          <div key={k} className="card row" aria-live="polite">
            <div className="flex flex-col"><span className="t-head">Foto {k}</span><span className="t-sec">{k === "sesudah" ? "Batas 50 m dari foto sebelum" : "Awal tahap"}</span></div>
            {r ? <span className={`tag ${r.valid ? "solid" : ""}`}>{r.valid ? <Check size={13} aria-hidden /> : <X size={13} aria-hidden />}{r.distance_m != null ? `${Math.round(r.distance_m)} m` : "Dicek verifikator"}</span>
              : <button type="button" className="btn-o" disabled={!stageId || sibuk} onClick={() => mulai(k)}><Camera size={16} aria-hidden />Ambil</button>}
          </div>
        );
      })}
      {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
    </div>
  );
}
