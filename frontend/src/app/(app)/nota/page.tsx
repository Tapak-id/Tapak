"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { Mascot } from "@/components/Mascot";
import { Screen } from "@/components/mobile";
import { tokoContoh } from "@/lib/demo";
import { idr } from "@/lib/format";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const tawar = tokoContoh[j.toko - 1]?.total ?? 0;
  const cocok = j.totalNota > 0 && j.totalNota === tawar;
  return (
    <Screen title="Foto nota" back="/bandingkan" actions={<button className="btn" onClick={() => router.push("/tahap/1")}>Simpan nota</button>}>
      <div className="card hero flex flex-col items-center gap-1 py-7"><Mascot size={44} /><span className="t-sec">Nota Toko {j.toko}</span></div>
      <div className="card">
        <label className="row"><span className="t-head">Total nota</span><input className="w-36 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label="Total nota, rupiah" value={j.totalNota || ""} onChange={(e) => set({ totalNota: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></label>
        <div className="row"><span className="t-head">Penawaran Toko {j.toko}</span><span className="t-head">{idr(tawar)}</span></div>
        <div className="row"><span className="t-head">Cocok</span>{j.totalNota ? <span className={`tag ${cocok ? "solid" : ""}`}>{cocok ? <><Check size={13} aria-hidden />Sama persis</> : `Selisih ${idr(Math.abs(j.totalNota - tawar))}`}</span> : <span className="t-sec">Isi total nota</span>}</div>
      </div>
    </Screen>
  );
}
