"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError, LIVE } from "@/lib/api";
import { ambilTahap } from "@/lib/stage";
import { Screen } from "@/components/mobile";
import { idr } from "@/lib/format";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const s = j.sesudah["sesudah-1"];
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  async function kirim() {
    if (!LIVE) return router.push("/disetujui");
    setSibuk(true); setGalat("");
    try {
      const t = await ambilTahap();
      if (!t) throw new ApiError(404, "Tahap tidak ditemukan.");
      await api.submitStage(t.id);
      router.push("/disetujui");
    } catch (e) { setGalat(e instanceof ApiError ? e.message : "Gagal mengirim. Coba lagi."); }
    finally { setSibuk(false); }
  }
  return (
    <Screen title="Kirim untuk persetujuan" back="/tahap/1" actions={<button className="btn" disabled={sibuk} onClick={kirim}>Kirim untuk persetujuan</button>}>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">Lokasi foto</span><span className="t-sec">Batas 50 m</span></div><span className="tag">{s ? (s.lolos ? <><Check size={13} aria-hidden />{s.jarakM} m dari foto awal</> : "Dicek verifikator") : "Belum ada foto"}</span></div>
        <div className="row"><span className="t-head">Waktu foto</span><span className="tag"><Check size={13} aria-hidden />Setelah tanggal didanai</span></div>
        <div className="row"><span className="t-head">Nota toko</span><span className="t-head">{idr(j.totalNota)}</span></div>
        <label className="row"><div className="flex flex-col"><span className="t-head">Upah tukang</span><span className="t-sec">Kamu isi</span></div>
          <input className="w-32 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label="Upah tukang, rupiah" value={j.upahTukang || ""} onChange={(e) => set({ upahTukang: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></label>
        <div className="row"><span className="t-head">Dana terpakai</span><span className="t-head">{idr(j.totalNota + j.upahTukang)}</span></div>
      </div>
      {galat && <p role="alert" className="t-sec m-0">{galat}</p>}
    </Screen>
  );
}
