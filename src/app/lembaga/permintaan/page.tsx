"use client";
import { useState } from "react";
import { Mascot } from "@/components/Mascot";
import { DesktopShell, Stat } from "@/components/desktop";

const awal = [{ r: "Rumah-A", minta: "Foto atap baru", tgl: "27 Nov", st: "Menunggu" }, { r: "Rumah-B", minta: "Dokumen tanah", tgl: "20 Nov", st: "Disetujui" }, { r: "Rumah-C", minta: "Foto atap baru", tgl: "18 Nov", st: "Ditolak" }];

export default function Page() {
  const [list, setList] = useState(awal); const [rumah, setRumah] = useState("Rumah-A"); const [minta, setMinta] = useState("Foto atap baru");
  const c = (s: string) => list.filter((x) => x.st === s).length;
  return (
    <DesktopShell title="Permintaan pembaruan" action={<button className="dbtn" type="button">Permintaan baru</button>}>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Terkirim" value={list.length} /><Stat label="Menunggu pemilik" value={c("Menunggu")} /><Stat label="Disetujui" value={c("Disetujui")} /><Stat label="Ditolak" value={c("Ditolak")} /></div>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="card" role="table"><div className="tr th" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1fr 1fr" }}>{["Rumah", "Diminta", "Dikirim", "Jawaban"].map((h) => <span key={h}>{h}</span>)}</div>
          {list.map((x, i) => <div key={i} className="tr" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1fr 1fr" }}><b>{x.r}</b><span>{x.minta}</span><span>{x.tgl}</span><span className="tag">{x.st === "Disetujui" ? "✓ " : ""}{x.st}</span></div>)}</div>
        <form className="card hero flex flex-col gap-3 p-5" onSubmit={(e) => { e.preventDefault(); setList((s) => [{ r: rumah, minta, tgl: "Hari ini", st: "Menunggu" }, ...s]); }}>
          <div className="flex items-center gap-3"><Mascot size={40} /><h2 className="t-head m-0">Permintaan baru</h2></div>
          <label className="flex flex-col gap-1 text-sm font-semibold">Rumah<select className="field" value={rumah} onChange={(e) => setRumah(e.target.value)}>{["Rumah-A", "Rumah-B", "Rumah-C", "Rumah-D"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Minta<select className="field" value={minta} onChange={(e) => setMinta(e.target.value)}>{["Foto atap baru", "Dokumen tanah", "Foto dapur"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <p className="t-sec m-0">Pemilik yang memutuskan. Kamu melihat versi baru hanya jika mereka setuju.</p>
          <button className="dbtn" type="submit">Kirim permintaan</button>
        </form>
      </div>
    </DesktopShell>
  );
}
