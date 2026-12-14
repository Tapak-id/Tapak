"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { DesktopShell, Stat } from "@/components/desktop";
import { daftarBerkas } from "@/lib/demo";
import { jt } from "@/lib/format";

export default function Page() {
  const sel = daftarBerkas[0];
  return (
    <DesktopShell title="Tinjau pengajuan">
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Masuk" value={daftarBerkas.length} /><Stat label="Perlu kelengkapan" value={daftarBerkas.filter((b) => b.status === "Perlu kelengkapan").length} /><Stat label="Siap diputuskan" value={daftarBerkas.filter((b) => b.status === "Siap diputuskan").length} /><Stat label="Sudah diputuskan" value={daftarBerkas.filter((b) => b.status === "Didanai").length} /></div>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="card" role="table">
          <div className="tr th" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1.4fr" }}>{["Rumah", "Pengajuan", "Status"].map((h) => <span key={h}>{h}</span>)}</div>
          {daftarBerkas.slice(0, 3).map((b, i) => <div key={b.id} role="row" className={`tr ${i === 0 ? "sel" : ""}`} style={{ gridTemplateColumns: "1fr 1.4fr 1.4fr" }}><b>{b.nama}</b><span>{i === 2 ? "Tahap 1 dan 2" : i === 1 ? "Tahap 1" : "3 tahap"}, {jt(b.diminta)}</span><span className="tag">{b.status === "Perlu kelengkapan" ? "✓ " : ""}{b.status === "Perlu kelengkapan" ? "Perlu kelengkapan" : "Siap diputuskan"}</span></div>)}
        </div>
        <aside className="card hero flex flex-col gap-3 p-5"><h2 className="t-head m-0">{sel.nama}, berkas diterima</h2>
          <div className="card">{[["Foto 6 titik", "Lengkap"], ["Rencana dan daftar biaya", "Lengkap"]].map(([a, t]) => <div key={a} className="row" style={{ minHeight: 48 }}><span className="t-head">{a}</span><span className="tag"><Check size={13} aria-hidden />{t}</span></div>)}
            <div className="row" style={{ minHeight: 48 }}><div className="flex flex-col"><span className="t-head">Status tanah</span><span className="t-sec">Wajib surat keterangan RT</span></div><b>Warisan</b></div>
            <div className="row" style={{ minHeight: 48 }}><div className="flex flex-col"><span className="t-head">Survei sampel</span><span className="t-sec">Hanya jika perlu</span></div><span className="tag">Atas izin pemilik</span></div></div>
          <Link href="/lembaga/permintaan" className="dbtn">Minta kelengkapan</Link><Link href="/lembaga/pendanaan" className="dbtn o">Lanjut, tetapkan pendanaan</Link></aside>
      </div>
    </DesktopShell>
  );
}
