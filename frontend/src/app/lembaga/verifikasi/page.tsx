"use client";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { api, ApiError, fotoUrl, LIVE, type AntreanTahap } from "@/lib/api";
import { DesktopShell } from "@/components/desktop";
import { penetapan } from "@/lib/demo";
import { idr } from "@/lib/format";

const antre = [["Rumah-A", "Tahap 1, atap"], ["Rumah-C", "Tahap 1, atap"]];

function Nyata() {
  const [antrean, setAntrean] = useState<AntreanTahap[] | null>(null);
  const [i, setI] = useState(0);
  const [hasil, setHasil] = useState("");
  const [alasan, setAlasan] = useState("");
  const [biaya, setBiaya] = useState(0);
  const muat = () => api.funderStages().then(setAntrean).catch(() => setAntrean([]));
  useEffect(() => { muat(); }, []);
  const a = antrean?.[i];
  async function putus(approve: boolean) {
    if (!a) return;
    try {
      await api.reviewStage(a.stage.id, approve ? { approve, actual_cost: biaya || undefined } : { approve, note: alasan });
      setHasil(approve ? "Tahap disetujui." : "Tahap ditolak, pemilik diberi tahu."); setI(0); setAlasan(""); muat();
    } catch (e) { setHasil(e instanceof ApiError ? e.message : "Gagal menyimpan keputusan."); }
  }
  return (
    <DesktopShell title="Verifikasi tahap">
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          <div className="card w-fit min-w-72">
            {antrean === null && <p className="t-sec m-0 p-4">Memuat…</p>}
            {antrean?.length === 0 && <p className="t-sec m-0 p-4">Tidak ada tahap yang menunggu.</p>}
            {antrean?.map((x, k) => <button key={x.stage.id} type="button" className={`row w-full border-0 bg-transparent text-left ${k === i ? "bg-blue-soft" : ""}`} onClick={() => { setI(k); setHasil(""); }}><span className="t-head">{x.code}</span><span className="t-sec">Tahap {x.stage.order}, {x.stage.name}</span><span className="tag">Menunggu</span></button>)}
          </div>
          {a && <div className="grid grid-cols-2 gap-3">{(["sebelum", "sesudah"] as const).map((c) => {
            const f = [...a.photos].reverse().find((p) => p.kind === c);
            return <div key={c} className="photo" style={{ aspectRatio: "4/3" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f && <img src={fotoUrl(f.id)} alt={`Foto ${c}`} />}<span className="cap">{c}</span></div>;
          })}</div>}
        </div>
        {a && <aside className="card hero flex flex-col gap-3 p-5" aria-live="polite">
          <h2 className="t-head m-0">{a.code}, Tahap {a.stage.order}</h2>
          <div className="card">
            {(["sebelum", "sesudah"] as const).map((c) => { const f = [...a.photos].reverse().find((p) => p.kind === c);
              return <div key={c} className="row"><span className="t-head">Foto {c}</span><span className="tag">{f ? (f.location_ok && f.time_ok ? <><Check size={13} aria-hidden />{f.distance_m != null ? `${Math.round(f.distance_m)} m` : "Lolos"}</> : "Perlu dicek") : "Belum ada"}</span></div>; })}
            <div className="row"><div className="flex flex-col"><span className="t-head">Saran AI</span><span className="t-sec">Hanya masukan, keputusan di tanganmu</span></div>
              <span className="t-sec text-right">{a.ai.tersedia === false ? "Tidak tersedia" : String(a.ai.putusan ?? a.ai.catatan ?? "Tersedia")}</span></div>
            {a.ai.alasan && <p className="t-sec m-0 p-3">{a.ai.alasan}</p>}
          </div>
          {hasil && <p className="m-0 font-semibold">{hasil}</p>}
          <label className="row"><span className="t-head">Realisasi biaya</span><input className="w-32 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label="Realisasi biaya, rupiah" value={biaya || ""} onChange={(e) => setBiaya(Number(e.target.value.replace(/\D/g, "")) || 0)} /></label>
          <button type="button" className="dbtn" onClick={() => putus(true)}>Setujui tahap</button>
          <input className="rounded-xl border-0 bg-blue-soft px-3 py-2" placeholder="Alasan bila ditolak" aria-label="Alasan penolakan" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
          <button type="button" className="dbtn o" disabled={!alasan.trim()} onClick={() => putus(false)}>Tolak</button>
        </aside>}
      </div>
    </DesktopShell>
  );
}

export default function Page() { return LIVE ? <Nyata /> : <Contoh />; }

function Contoh() {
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
