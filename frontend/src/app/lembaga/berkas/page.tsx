"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { DesktopShell, Stat } from "@/components/desktop";
import { daftarBerkas as contoh, type Berkas } from "@/lib/demo";
import { api, LIVE } from "@/lib/api";
import { jt } from "@/lib/format";

const tone = (s: Berkas["status"]) => (s === "Didanai" ? "tag" : s === "Siap diputuskan" ? "tag" : "tag");

export default function Page() {
  const [daftarBerkas, setDaftar] = useState<Berkas[]>(LIVE ? [] : contoh);
  const [q, setQ] = useState(""); const [f, setF] = useState("Semua"); const [selId, setSelId] = useState<string | null>(null);
  useEffect(() => {
    if (!LIVE) return;
    Promise.all([api.funderHomes(), api.funderApplications()]).then(([homes, apps]) => {
      const byHome = new Map(apps.map((a) => [a.home_id, a]));
      setDaftar(homes.map((h) => {
        const a = byHome.get(h.id);
        const status: Berkas["status"] = a?.status === "didanai" ? "Didanai" : a && a.status !== "perlu_kelengkapan" ? "Siap diputuskan" : "Perlu kelengkapan";
        return { id: String(h.id), nama: `Rumah ${h.code}`, kode: h.code, wilayah: h.rt_rw ?? "-", status, bahanAtap: "-", dokumenTanah: "-", foto: h.photo_count, diminta: a?.diminta_atas ?? h.total_high };
      }));
    }).catch(() => setDaftar([]));
  }, []);
  const sel = daftarBerkas.find((b) => b.id === selId) ?? daftarBerkas[0];
  const list = daftarBerkas.filter((b) => (b.nama + b.kode).toLowerCase().includes(q.toLowerCase()) && (f === "Semua" || b.status === f));
  const n = (s: Berkas["status"]) => daftarBerkas.filter((b) => b.status === s).length;
  return (
    <DesktopShell title="Berkas yang boleh kamu lihat" action={<Link href="/lembaga/permintaan" className="dbtn">Minta pembaruan</Link>}>
      <p className="t-sec mb-4 mt-0">Dokumentasi awal dari pemilik, bukan pengganti survei dan bukan keputusan layak.</p>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Semua berkas" value={daftarBerkas.length} /><Stat label="Perlu kelengkapan" value={n("Perlu kelengkapan")} /><Stat label="Siap diputuskan" value={n("Siap diputuskan")} /><Stat label="Didanai" value={n("Didanai")} /></div>
          <div className="flex flex-wrap items-center gap-2">
            <input className="field w-60" style={{ height: 40 }} placeholder="Cari rumah atau kode" aria-label="Cari" value={q} onChange={(e) => setQ(e.target.value)} />
            {["Semua", "Perlu kelengkapan", "Siap diputuskan"].map((x) => <button key={x} type="button" className={`tag ${f === x ? "solid" : ""}`} onClick={() => setF(x)}>{x}</button>)}
          </div>
          <div className="card" role="table">
            <div className="tr th" role="row" style={{ gridTemplateColumns: "1.2fr 1fr 1fr 1.4fr" }}>{["Rumah", "Kode", "Wilayah", "Status"].map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
            {list.map((b) => (
              <div key={b.id} role="row" tabIndex={0} aria-selected={sel?.id === b.id} className={`tr cursor-pointer ${sel?.id === b.id ? "sel" : ""}`} style={{ gridTemplateColumns: "1.2fr 1fr 1fr 1.4fr" }} onClick={() => setSelId(b.id)} onKeyDown={(e) => e.key === "Enter" && setSelId(b.id)}>
                <b role="cell">{b.nama}</b><span role="cell">{b.kode}</span><span role="cell">{b.wilayah}</span><span role="cell"><span className={tone(b.status)}>{b.status === "Didanai" && "✓ "}{b.status}</span></span>
              </div>
            ))}
          </div>
        </div>
        {sel && <aside className="card hero flex flex-col gap-3 p-5" aria-label="Ringkasan berkas">
          <div className="flex items-center justify-between"><h2 className="t-head m-0">{sel.nama}</h2><span className="tag">{sel.status}</span></div>
          <div className="flex items-center gap-3"><Mascot size={40} /><span className="t-sec">Dibagikan pemilik kepadamu. Versi 1.</span></div>
          <div className="card">{[["Bahan atap", sel.bahanAtap], ["Dokumen tanah", sel.dokumenTanah], ["Foto", String(sel.foto)], ["Jumlah diminta", jt(sel.diminta)]].map(([a, b]) => <div key={a} className="row" style={{ minHeight: 48 }}><span className="t-sec">{a}</span><b>{b}</b></div>)}</div>
          <Link href={`/lembaga/berkas/${sel.id}`} className="dbtn">Buka berkas</Link>
        </aside>}
      </div>
    </DesktopShell>
  );
}
