"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { DesktopShell, Stat } from "@/components/desktop";
import { daftarBerkas } from "@/lib/demo";
import { jt } from "@/lib/format";
import { useEffect, useState } from "react";
import { api, LIVE, type Application } from "@/lib/api";

function Contoh() {
  const sel = daftarBerkas[0];
  return (
    <DesktopShell title="Tinjau pengajuan">
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Masuk" value={daftarBerkas.length} /><Stat label="Perlu kelengkapan" value={daftarBerkas.filter((b) => b.status === "Perlu kelengkapan").length} /><Stat label="Siap diputuskan" value={daftarBerkas.filter((b) => b.status === "Siap diputuskan").length} /><Stat label="Sudah diputuskan" value={daftarBerkas.filter((b) => b.status === "Didanai").length} /></div>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="card" role="table">
          <div className="tr th" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1.4fr" }}>{["Rumah", "Pengajuan", "Status"].map((h) => <span key={h}>{h}</span>)}</div>
          {daftarBerkas.slice(0, 3).map((b, i) => <div key={b.id} role="row" data-tour={i === 0 ? "baris" : undefined} className={`tr ${i === 0 ? "sel" : ""}`} style={{ gridTemplateColumns: "1fr 1.4fr 1.4fr" }}><b>{b.nama}</b><span>{i === 2 ? "Tahap 1 dan 2" : i === 1 ? "Tahap 1" : "3 tahap"}, {jt(b.diminta)}</span><span className="tag">{b.status === "Perlu kelengkapan" ? "✓ " : ""}{b.status === "Perlu kelengkapan" ? "Perlu kelengkapan" : "Siap diputuskan"}</span></div>)}
        </div>
        <aside data-tour="berkas" className="card hero flex flex-col gap-3 p-5"><h2 className="t-head m-0">{sel.nama}, berkas diterima</h2>
          <div className="card">{[["Foto 6 titik", "Lengkap"], ["Rencana dan daftar biaya", "Lengkap"]].map(([a, t]) => <div key={a} className="row" style={{ minHeight: 48 }}><span className="t-head">{a}</span><span className="tag"><Check size={13} aria-hidden />{t}</span></div>)}
            <div className="row" style={{ minHeight: 48 }}><div className="flex flex-col"><span className="t-head">Status tanah</span><span className="t-sec">Wajib surat keterangan RT</span></div><b>Warisan</b></div>
            <div className="row" style={{ minHeight: 48 }}><div className="flex flex-col"><span className="t-head">Survei sampel</span><span className="t-sec">Hanya jika perlu</span></div><span className="tag">Atas izin pemilik</span></div></div>
          <Link href="/lembaga/permintaan" className="dbtn">Minta kelengkapan</Link><Link href="/lembaga/pendanaan" data-tour="lanjut-dana" className="dbtn o">Lanjut, tetapkan pendanaan</Link></aside>
      </div>
    </DesktopShell>
  );
}

const STATUS: Record<string, string> = { diajukan: "Baru masuk", ditinjau: "Ditinjau", perlu_kelengkapan: "Perlu kelengkapan", didanai: "Didanai", ditolak: "Ditolak" };

function Live() {
  const [apps, setApps] = useState<Application[]>([]);
  const [sel, setSel] = useState(0);
  const [catatan, setCatatan] = useState("");
  const [pesan, setPesan] = useState("");
  const muat = () => api.funderApplications().then(setApps).catch(() => setPesan("Gagal memuat pengajuan."));
  useEffect(() => { muat(); }, []);
  const a = apps[sel];
  const pilih = (i: number) => { setSel(i); try { sessionStorage.setItem("tapak-app", String(apps[i].id)); } catch { /* abaikan */ } };
  const ubah = async (status: string, note?: string) => {
    try { await api.setStatus(a.id, status, note); setPesan(""); setCatatan(""); await muat(); }
    catch (e) { setPesan(e instanceof Error ? e.message : "Gagal menyimpan."); }
  };
  const hitung = (st: string) => apps.filter((x) => x.status === st).length;
  return (
    <DesktopShell title="Tinjau pengajuan">
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Masuk" value={apps.length} /><Stat label="Perlu kelengkapan" value={hitung("perlu_kelengkapan")} /><Stat label="Siap diputuskan" value={hitung("diajukan") + hitung("ditinjau")} /><Stat label="Sudah diputuskan" value={hitung("didanai") + hitung("ditolak")} /></div>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="card" role="table">
          <div className="tr th" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1.4fr" }}>{["Rumah", "Pengajuan", "Status"].map((h) => <span key={h}>{h}</span>)}</div>
          {apps.map((b, i) => <button key={b.id} type="button" role="row" onClick={() => pilih(i)} className={`tr w-full text-left ${i === sel ? "sel" : ""}`} style={{ gridTemplateColumns: "1fr 1.4fr 1.4fr" }}><b>{b.kode}</b><span>Tahap {b.stage_orders.join(", ")}, {jt(b.diminta_atas)}</span><span className="tag">{STATUS[b.status] ?? b.status}</span></button>)}
          {apps.length === 0 && <div className="tr" role="row"><span className="t-sec">Belum ada pengajuan masuk.</span></div>}
        </div>
        {a && (
          <aside className="card hero flex flex-col gap-3 p-5"><h2 className="t-head m-0">{a.kode}, berkas diterima</h2>
            <div className="card">{[["Foto", a.kelengkapan?.foto], ["Rencana dan daftar biaya", a.kelengkapan?.rencana]].map(([t, ok]) => <div key={String(t)} className="row" style={{ minHeight: 48 }}><span className="t-head">{t}</span><span className="tag">{ok ? <><Check size={13} aria-hidden />Lengkap</> : "Belum"}</span></div>)}
              <div className="row" style={{ minHeight: 48 }}><div className="flex flex-col"><span className="t-head">Diminta</span><span className="t-sec">Rentang biaya tahap diajukan</span></div><b>{jt(a.diminta_bawah)}–{jt(a.diminta_atas)}</b></div></div>
            {a.status !== "didanai" && a.status !== "ditolak" && <>
              <input className="rounded-xl border-0 bg-blue-soft px-3 py-2" placeholder="Catatan kelengkapan, mis. surat keterangan RT" aria-label="Catatan kelengkapan" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
              <button type="button" className="dbtn" disabled={catatan.trim().length < 3} onClick={() => ubah("perlu_kelengkapan", catatan.trim())}>Minta kelengkapan</button>
              <button type="button" className="dbtn o" onClick={() => ubah("ditinjau")}>Tandai sedang ditinjau</button>
              <Link href="/lembaga/pendanaan" onClick={() => { try { sessionStorage.setItem("tapak-app", String(a.id)); } catch { /* abaikan */ } }} className="dbtn o">Lanjut, tetapkan pendanaan</Link>
            </>}
            {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
          </aside>
        )}
      </div>
    </DesktopShell>
  );
}

export default function Page() { return LIVE ? <Live /> : <Contoh />; }
