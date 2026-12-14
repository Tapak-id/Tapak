"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { DesktopShell, Stat } from "@/components/desktop";
import { program, rab } from "@/lib/demo";
import { jt } from "@/lib/format";

export default function Page() {
  const [nom, setNom] = useState<Record<number, number>>({ 1: 5_800_000, 2: 3_700_000, 3: 0 });
  const [ok, setOk] = useState(false);
  const total = Object.values(nom).reduce((a, b) => a + b, 0);
  const lewat = total > program.plafon;
  return (
    <DesktopShell title="Tetapkan pendanaan" action={<button className="dbtn" type="button" disabled={lewat} onClick={() => setOk(true)}>Simpan keputusan</button>}>
      <div className="mb-4 grid grid-cols-3 gap-3"><Stat label="Diajukan" value={`${jt(rab.reduce((a, t) => a + t.atas, 0))}, 3 tahap`} /><Stat label="Plafon program" value={jt(program.plafon)} /><Stat label="Didanai" value={<span className={lewat ? "text-bad" : ""}>{jt(total)}</span>} /></div>
      <div className="card" role="table">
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
      <p className="t-sec mt-3">{ok ? "Keputusan tersimpan. Pemilik diberi tahu." : "Pencairan lewat sistem keuangan lembaga. Aplikasi hanya mencatat keputusan."}</p>
    </DesktopShell>
  );
}
