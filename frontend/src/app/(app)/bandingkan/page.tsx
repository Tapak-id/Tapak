"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Screen } from "@/components/mobile";
import { tokoContoh } from "@/lib/demo";
import { idr } from "@/lib/format";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const [tot, setTot] = useState(tokoContoh.map((t) => t.total));
  const min = Math.min(...tot);
  const pilih = j.toko;
  return (
    <Screen title="Bandingkan toko" back="/belanja" actions={<button className="btn" onClick={() => { set({ toko: pilih, totalNota: tot[pilih - 1] }); router.push("/nota"); }}>Pilih Toko {pilih}</button>}>
      <p className="t-sec m-0">Tanya lewat telepon atau datang langsung, lalu isi totalnya.</p>
      <div className="card" role="radiogroup" aria-label="Pilih toko">
        {tot.map((v, i) => (
          <div key={i} className="row">
            <button type="button" role="radio" aria-checked={pilih === i + 1} onClick={() => set({ toko: i + 1 })} className="flex items-center gap-3 border-0 bg-transparent p-0 text-left">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${pilih === i + 1 ? "border-navy bg-navy text-white" : "border-[#c9d6f2]"}`}>{pilih === i + 1 && <Check size={14} aria-hidden />}</span>
              <span className="t-head whitespace-nowrap">Toko {i + 1}</span>{v === min && <span className="tag solid"><Check size={13} aria-hidden />Termurah</span>}
            </button>
            <input className="w-28 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label={`Total Toko ${i + 1}, rupiah`} value={v} onChange={(e) => setTot((s) => s.map((x, k) => (k === i ? Number(e.target.value.replace(/\D/g, "")) || 0 : x)))} />
          </div>
        ))}
      </div>
      <p className="t-sec m-0">Terendah {idr(min)}. Kamu bebas memilih toko mana saja.</p>
    </Screen>
  );
}
