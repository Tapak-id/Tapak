"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, ApiError, LIVE } from "@/lib/api";
import { ambilTahap } from "@/lib/stage";
import { Mascot } from "@/components/Mascot";
import { Screen } from "@/components/mobile";
import { tokoContoh } from "@/lib/demo";
import { idr } from "@/lib/format";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const tawar = tokoContoh[j.toko - 1]?.total ?? 0;
  const [berkas, setBerkas] = useState<File | null>(null);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function pilih(f?: File) {
    if (!f) return;
    setBerkas(f); setPesan("");
    if (!LIVE) return;
    setSibuk(true);
    try {
      const t = await ambilTahap();
      if (!t) return;
      const r = await api.scanNota(t.id, f);
      if (r.terbaca && r.total_nota) set({ totalNota: r.total_nota });
      setPesan(r.perlu_tinjau || !r.terbaca ? "Periksa angka total, bacaan otomatis mungkin keliru." : "Total terbaca otomatis. Periksa sebelum disimpan.");
    } catch (e) { setPesan(e instanceof ApiError && e.status === 503 ? "Bacaan otomatis belum aktif. Isi total nota sendiri." : "Nota belum terbaca. Isi total nota sendiri."); }
    finally { setSibuk(false); }
  }
  async function simpan() {
    if (!LIVE) return router.push("/tahap/1");
    if (!berkas) return setPesan("Foto nota dulu.");
    setSibuk(true);
    try {
      const t = await ambilTahap();
      if (!t) throw new ApiError(404, "Tahap tidak ditemukan.");
      await api.addNota(t.id, j.toko, j.totalNota, berkas);
      router.push("/tahap/1");
    } catch (e) { setPesan(e instanceof ApiError ? e.message : "Nota gagal disimpan."); }
    finally { setSibuk(false); }
  }
  const cocok = j.totalNota > 0 && j.totalNota === tawar;
  return (
    <Screen title="Foto nota" back="/bandingkan" actions={<button className="btn" disabled={sibuk} onClick={simpan}>Simpan nota</button>}>
      <div className="card hero flex flex-col items-center gap-1 py-7"><Mascot size={44} /><span className="t-sec">Nota Toko {j.toko}</span>
        <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { pilih(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" className="btn-o" onClick={() => input.current?.click()}>{berkas ? "Ganti foto nota" : "Foto nota"}</button></div>
      <div className="card">
        <label className="row"><span className="t-head">Total nota</span><input className="w-36 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label="Total nota, rupiah" value={j.totalNota || ""} onChange={(e) => set({ totalNota: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></label>
        <div className="row"><span className="t-head">Penawaran Toko {j.toko}</span><span className="t-head">{idr(tawar)}</span></div>
        <div className="row"><span className="t-head">Cocok</span>{j.totalNota ? <span className={`tag ${cocok ? "solid" : ""}`}>{cocok ? <><Check size={13} aria-hidden />Sama persis</> : `Selisih ${idr(Math.abs(j.totalNota - tawar))}`}</span> : <span className="t-sec">Isi total nota</span>}</div>
      </div>
      {pesan && <p role="status" className="t-sec m-0">{pesan}</p>}
    </Screen>
  );
}
