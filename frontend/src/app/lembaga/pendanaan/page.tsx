"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { DesktopShell, Stat } from "@/components/desktop";
import { program, rab } from "@/lib/demo";
import { jt } from "@/lib/format";
import { useEffect } from "react";
import { api, LIVE, type Application, type Funder, type HomeDetail } from "@/lib/api";

function Contoh() {
  const [nom, setNom] = useState<Record<number, number>>({ 1: 5_800_000, 2: 3_700_000, 3: 0 });
  const [ok, setOk] = useState(false);
  const total = Object.values(nom).reduce((a, b) => a + b, 0);
  const lewat = total > program.plafon;
  return (
    <DesktopShell title="Tetapkan pendanaan" action={<button className="dbtn" data-tour="simpan-keputusan" type="button" disabled={lewat} onClick={() => setOk(true)}>Simpan keputusan</button>}>
      <div className="mb-4 grid grid-cols-3 gap-3"><Stat label="Diajukan" value={`${jt(rab.reduce((a, t) => a + t.atas, 0))}, 3 tahap`} /><Stat label="Plafon program" value={jt(program.plafon)} /><Stat label="Didanai" value={<span className={lewat ? "text-bad" : ""}>{jt(total)}</span>} /></div>
      <div className="card" role="table" data-tour="tabel-dana">
        <div className="tr th" role="row" style={{ gridTemplateColumns: "1.4fr 1fr 1.6fr 1fr" }}>{["Tahap", "Jumlah", "Pencairan", "Keputusan"].map((h) => <span key={h}>{h}</span>)}</div>
        {rab.map((t) => (
          <div key={t.tahap} className="tr" role="row" style={{ gridTemplateColumns: "1.4fr 1fr 1.6fr 1fr" }}>
            <b>Tahap {t.tahap}, {t.nama.toLowerCase()}</b>
            <input className="w-28 rounded-xl border-0 bg-blue-soft px-3 py-2 font-semibold" inputMode="numeric" aria-label={`Jumlah tahap ${t.tahap}, rupiah`} value={nom[t.tahap]} onChange={(e) => setNom((s) => ({ ...s, [t.tahap]: Number(e.target.value.replace(/\D/g, "")) || 0 }))} />
            <span className="t-sec">{nom[t.tahap] === 0 ? "Di luar jenis pekerjaan program" : t.tahap === 1 ? "Pencairan 1, langsung" : `Pencairan ${t.tahap}, setelah Tahap ${t.tahap - 1} disetujui`}</span>
            <span className={`tag ${nom[t.tahap] ? "solid" : ""}`}>{nom[t.tahap] ? <><Check size={13} aria-hidden />Didanai</> : "Tidak didanai"}</span>
          </div>
        ))}
      </div>
      {lewat && <p role="alert" className="mt-3 font-semibold text-bad">Total melebihi plafon program ({jt(program.plafon)}).</p>}
      <p className="t-sec mt-3" data-tour={ok ? "tersimpan" : undefined}>{ok ? "Keputusan tersimpan. Pemilik diberi tahu." : "Pencairan lewat sistem keuangan lembaga. Aplikasi hanya mencatat keputusan."}</p>
    </DesktopShell>
  );
}

function Live() {
  const [a, setA] = useState<Application | null>(null);
  const [rumah, setRumah] = useState<HomeDetail | null>(null);
  const [lembaga, setLembaga] = useState<Funder | null>(null);
  const [nom, setNom] = useState<Record<number, number>>({});
  const [ok, setOk] = useState("");
  const [galat, setGalat] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const id = Number(sessionStorage.getItem("tapak-app"));
        const daftar = await api.funderApplications();
        const cari = daftar.find((x) => x.id === id) ?? daftar[0];
        if (!cari) return;
        setA(cari);
        const [h, fs] = await Promise.all([api.home(cari.home_id), api.funders()]);
        setRumah(h);
        const f = fs.find((x) => x.lembaga === cari.lembaga) ?? null;
        setLembaga(f);
        let sisa = f?.plafon ?? 0;
        const awal: Record<number, number> = {};
        for (const t of h.plan?.stages ?? []) {
          if (!cari.stage_orders.includes(t.order)) continue;
          const cocok = !f || f.pekerjaan.some((p) => t.name.toLowerCase().includes(p.toLowerCase()));
          const mid = Math.round((t.cost_low + t.cost_high) / 2 / 100_000) * 100_000;
          awal[t.order] = cocok ? Math.min(mid, sisa) : 0;
          sisa -= awal[t.order];
        }
        setNom(awal);
      } catch { setGalat("Gagal memuat pengajuan."); }
    })();
  }, []);

  const tahap = (rumah?.plan?.stages ?? []).filter((t) => a?.stage_orders.includes(t.order));
  const total = Object.values(nom).reduce((x, y) => x + y, 0);
  const plafon = lembaga?.plafon ?? 0;
  const lewat = plafon > 0 && total > plafon;
  const putus = a?.status === "didanai" || a?.status === "ditolak";
  const simpan = async () => {
    if (!a) return;
    const didanai = tahap.filter((t) => (nom[t.order] ?? 0) > 0).sort((x, y) => x.order - y.order);
    try {
      const hasil = await api.decide(a.id, didanai.length === 0
        ? { termin: [], tidak_didanai: [], alasan_tolak: "Di luar jenis pekerjaan program" }
        : {
          termin: didanai.map((t, i) => ({ tahap: t.order, nominal: nom[t.order], syarat: i === 0 ? "langsung" as const : "setelah_tahap_sebelumnya" as const })),
          tidak_didanai: tahap.filter((t) => !(nom[t.order] > 0)).map((t) => ({ tahap: t.order, alasan: "Di luar jenis pekerjaan program" })),
          dasar: "Sesuai rencana dan plafon program",
        });
      setA(hasil); setOk("Keputusan tersimpan. Pemilik diberi tahu."); setGalat("");
    } catch (e) { setGalat(e instanceof Error ? e.message : "Gagal menyimpan keputusan."); }
  };
  return (
    <DesktopShell title="Tetapkan pendanaan" action={<button className="dbtn" type="button" disabled={lewat || !a || putus} onClick={simpan}>Simpan keputusan</button>}>
      <div className="mb-4 grid grid-cols-3 gap-3"><Stat label="Diajukan" value={a ? `${jt(a.diminta_atas)}, ${a.stage_orders.length} tahap` : "-"} /><Stat label="Plafon program" value={jt(plafon)} /><Stat label="Didanai" value={<span className={lewat ? "text-bad" : ""}>{jt(total)}</span>} /></div>
      <div className="card" role="table">
        <div className="tr th" role="row" style={{ gridTemplateColumns: "1.4fr 1fr 1.6fr 1fr" }}>{["Tahap", "Jumlah", "Pencairan", "Keputusan"].map((h) => <span key={h}>{h}</span>)}</div>
        {tahap.map((t, i) => (
          <div key={t.order} className="tr" role="row" style={{ gridTemplateColumns: "1.4fr 1fr 1.6fr 1fr" }}>
            <b>Tahap {t.order}, {t.name.toLowerCase()}</b>
            <input className="w-28 rounded-xl border-0 bg-blue-soft px-3 py-2 font-semibold" inputMode="numeric" aria-label={`Jumlah tahap ${t.order}, rupiah`} disabled={putus} value={nom[t.order] ?? 0} onChange={(e) => setNom((s) => ({ ...s, [t.order]: Number(e.target.value.replace(/\D/g, "")) || 0 }))} />
            <span className="t-sec">{!nom[t.order] ? "Di luar jenis pekerjaan program" : i === 0 ? "Pencairan 1, langsung" : "Cair setelah tahap sebelumnya disetujui"}</span>
            <span className={`tag ${nom[t.order] ? "solid" : ""}`}>{nom[t.order] ? <><Check size={13} aria-hidden />Didanai</> : "Tidak didanai"}</span>
          </div>
        ))}
      </div>
      {lewat && <p role="alert" className="mt-3 font-semibold text-bad">Total melebihi plafon program ({jt(plafon)}).</p>}
      {galat && <p role="alert" className="mt-3 font-semibold text-bad">{galat}</p>}
      <p className="t-sec mt-3">{ok || (putus ? "Pengajuan ini sudah diputuskan." : "Pencairan lewat sistem keuangan lembaga. Aplikasi hanya mencatat keputusan.")}</p>
    </DesktopShell>
  );
}

export default function Page() { return LIVE ? <Live /> : <Contoh />; }
