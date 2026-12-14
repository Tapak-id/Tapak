"use client";
import { useState } from "react";
import { Mascot } from "@/components/Mascot";
import { DesktopShell } from "@/components/desktop";
import { Switch } from "@/components/mobile";

export default function Page() {
  const [n, setN] = useState([true, true, false]);
  const lbl = ["Pemilik menjawab permintaan", "Ada versi baru yang dibagikan kepada kami", "Ringkasan mingguan lewat email"];
  return (
    <DesktopShell title="Pengaturan">
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <h2 className="t-head m-0">Tim</h2>
          <div className="card">{[["[Nama 1]", "Admin", "Aktif"], ["[Nama 2]", "Peninjau", "Aktif"], ["[Nama 3]", "Peninjau", "Diundang"]].map(([a, b, c]) => <div key={a} className="row"><b>{a}</b><span className="t-sec">{b}</span><span className="tag">{c}</span></div>)}</div>
          <h2 className="t-head m-0">Notifikasi</h2>
          <div className="card">{lbl.map((t, i) => <div key={t} className="row"><span className="t-head">{t}</span><Switch label={t} checked={n[i]} onChange={(v) => setN((s) => s.map((x, k) => (k === i ? v : x)))} /></div>)}</div>
        </div>
        <aside className="card hero flex flex-col items-center gap-2 p-6 text-center"><Mascot size={72} /><h2 className="t-head m-0">Lembaga Z</h2><p className="t-sec m-0">Kamu hanya melihat berkas yang diizinkan pemilik.</p><button className="dbtn w-full" type="button">Undang rekan</button></aside>
      </div>
    </DesktopShell>
  );
}
