"use client";
import { useRouter } from "next/navigation";
import { Screen, Tag } from "@/components/mobile";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const p = j.profil;
  const up = (x: Partial<typeof p>) => set({ profil: { ...p, ...x } });
  const num = "w-24 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold";
  const txt = "w-44 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold";
  return (
    <Screen title="Data dasar rumah" back="/beranda" actions={<button className="btn" onClick={() => router.push("/foto")}>Lanjut, foto rumah</button>}>
      <div className="flex items-center justify-between"><span className="t-sec">Langkah 1 dari 3</span><Tag>Boleh dibantu pendamping</Tag></div>
      <div className="card">
        <label className="row"><span className="t-head">Penghuni (orang)</span><input className={num} inputMode="numeric" value={p.penghuni} onChange={(e) => up({ penghuni: Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) })} /></label>
        <label className="row"><span className="t-head">Ukuran rumah (m²)</span><input className={num} inputMode="decimal" value={p.ukuran} onChange={(e) => up({ ukuran: Number(e.target.value.replace(",", ".")) || 0 })} /></label>
        <label className="row"><span className="t-head">Status tanah</span><select className={txt} value={p.statusTanah} onChange={(e) => up({ statusTanah: e.target.value })}>{["SHM", "AJB", "Warisan (girik)", "Warisan, belum dipecah", "Lainnya"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="row"><span className="t-head">Air bersih</span><select className={txt} value={p.air} onChange={(e) => up({ air: e.target.value })}>{["Ledeng", "Sumur", "Air galon", "Sumur tetangga"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="row"><span className="t-head">Jamban</span><select className={txt} value={p.jamban} onChange={(e) => up({ jamban: e.target.value })}>{["Belum ada tangki", "Leher angsa + septik", "Tidak punya, numpang"].map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>
      <p className="t-sec m-0">Isian ini dipakai untuk menyusun rencana perbaikan. Tidak dibagikan sebelum kamu mengizinkan.</p>
    </Screen>
  );
}
