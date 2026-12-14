"use client";
import { Camera, Check } from "lucide-react";
import { useRef, useState } from "react";
import { api, ApiError, homeId, type Dokumen } from "@/lib/api";

const JENIS = [["surat_keterangan", "Surat keterangan"], ["status_tanah", "Dokumen tanah"]] as const;

/** Unggah dokumen pendukung. KTP sengaja tidak ada: diserahkan langsung ke lembaga. */
export function DokumenUnggah() {
  const [hasil, setHasil] = useState<Record<string, Dokumen>>({});
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const aktif = useRef<string>(JENIS[0][0]);
  const input = useRef<HTMLInputElement>(null);

  async function kirim(f?: File) {
    const hid = homeId();
    if (!f || !hid) return setPesan(hid ? "" : "Isi data rumah dulu.");
    setSibuk(true); setPesan("");
    try { const d = await api.uploadDokumen(hid, aktif.current, f); setHasil((h) => ({ ...h, [aktif.current]: d })); }
    catch (e) { setPesan(e instanceof ApiError ? e.message : "Dokumen gagal dikirim."); }
    finally { setSibuk(false); }
  }
  return (
    <div className="flex flex-col gap-3">
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { kirim(e.target.files?.[0]); e.target.value = ""; }} />
      {JENIS.map(([k, nama]) => {
        const d = hasil[k];
        return (
          <div key={k} className="card row" aria-live="polite">
            <div className="flex flex-col"><span className="t-head">{nama}</span>
              <span className="t-sec">{d ? (d.perlu_tinjau ? "Akan diperiksa petugas" : "Terbaca") : "Satu halaman penuh, datar"}</span></div>
            {d ? <span className="tag solid"><Check size={13} aria-hidden />Terkirim</span>
              : <button type="button" className="btn-o" disabled={sibuk} onClick={() => { aktif.current = k; input.current?.click(); }}><Camera size={16} aria-hidden />Foto</button>}
          </div>
        );
      })}
      {Object.values(hasil).flatMap((d) => d.hasil.peringatan ?? []).map((w, i) => <p key={i} className="t-sec m-0">{w}</p>)}
      {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
    </div>
  );
}
