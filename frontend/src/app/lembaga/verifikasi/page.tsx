"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { DesktopShell } from "@/components/desktop";
import { penetapan } from "@/lib/demo";
import { idr } from "@/lib/format";

const antre = [["Rumah-A", "Tahap 1, atap"], ["Rumah-C", "Tahap 1, atap"]];

export default function Page() {
  const [i, setI] = useState(0); const [hasil, setHasil] = useState("");
  return (
    <DesktopShell title="Verifikasi tahap">
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          <div className="card w-fit min-w-72">{antre.map(([a, b], k) => <button key={a} type="button" className={`row w-full border-0 bg-transparent text-left ${k === i ? "bg-blue-soft" : ""}`} onClick={() => { setI(k); setHasil(""); }}><span className="t-head">{a}</span><span className="t-sec">{b}</span><span className="tag">Menunggu</span></button>)}</div>
          <div className="grid grid-cols-2 gap-3">{["Sebelum", "Sesudah"].map((c) => <div key={c} className="photo" style={{ aspectRatio: "4/3" }}><span className="cap">{c}</span></div>)}</div>
        </div>
        <aside className="card hero flex flex-col gap-3 p-5" aria-live="polite">
          <h2 className="t-head m-0">{antre[i][0]}, Tahap 1</h2>
          <div className="card">
            <div className="row"><div className="flex flex-col"><span className="t-head">Lokasi</span><span className="t-sec">Batas 50 m</span></div><span className="tag"><Check size={13} aria-hidden />12 m dari foto awal</span></div>
            <div className="row"><span className="t-head">Waktu</span><span className="tag"><Check size={13} aria-hidden />Setelah tanggal didanai</span></div>
            <div className="row"><div className="flex flex-col"><span className="t-head">Nota</span><span className="t-sec">Sama dengan penawaran Toko 2</span></div><b>{idr(3_703_000)}</b></div>
            <div className="row"><div className="flex flex-col"><span className="t-head">Realisasi</span><span className="t-sec">Barang dan upah</span></div><b>{idr(5_603_000)}</b></div>
          </div>
          {hasil ? <p className="m-0 font-semibold">{hasil}</p> : <>
            <button type="button" className="dbtn" onClick={() => setHasil(`Tahap disetujui. Pencairan ${penetapan.termin[1].ke} siap dicairkan lewat keuangan lembaga.`)}>Setujui, cairkan pencairan 2</button>
            <button type="button" className="dbtn o" onClick={() => setHasil("Kunjungan diminta. Pemilik diberi tahu untuk menyetujui jadwal.")}>Minta kunjungan</button></>}
        </aside>
      </div>
    </DesktopShell>
  );
}
