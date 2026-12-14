"use client";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { DesktopShell } from "@/components/desktop";
import { program } from "@/lib/demo";
import { idr } from "@/lib/format";

export default function Page() {
  const [nama, setNama] = useState("Rumah Layak");
  const [wilayah, setWilayah] = useState("Kelurahan X, RW 02, RT 05–07");
  const [kuota, setKuota] = useState(program.kuota);
  const [plafon, setPlafon] = useState(program.plafon);
  const [kerja, setKerja] = useState<string[]>(program.pekerjaan);
  const [syarat, setSyarat] = useState("Tanah warisan wajib surat RT; tanah sengketa tidak diterima");
  const [skema, setSkema] = useState("Termin per tahap; termin berikutnya cair setelah tahap sebelumnya disetujui");
  const [simpan, setSimpan] = useState(false);
  const kode = `${nama.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "PR"}-01`;
  const toggle = (x: string) => setKerja((s) => (s.includes(x) ? s.filter((y) => y !== x) : [...s, x]));
  const f = "w-full max-w-sm rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold";
  return (
    <DesktopShell title="Buat program" action={<button className="dbtn" type="button" onClick={() => setSimpan(true)}>Simpan program</button>}>
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="card">
          {[["Nama program", <input key="a" className={f} value={nama} onChange={(e) => setNama(e.target.value)} aria-label="Nama program" />],
            ["Wilayah", <input key="b" className={f} value={wilayah} onChange={(e) => setWilayah(e.target.value)} aria-label="Wilayah" />],
            ["Kuota (rumah)", <input key="c" className={f} inputMode="numeric" value={kuota} onChange={(e) => setKuota(Number(e.target.value.replace(/\D/g, "")) || 0)} aria-label="Kuota" />],
            ["Plafon per rumah", <input key="d" className={f} inputMode="numeric" value={plafon} onChange={(e) => setPlafon(Number(e.target.value.replace(/\D/g, "")) || 0)} aria-label="Plafon per rumah" />],
            ["Jenis pekerjaan", <span key="e" className="flex gap-2">{["atap", "jamban", "lantai", "dinding"].map((x) => <button key={x} type="button" aria-pressed={kerja.includes(x)} className={`tag ${kerja.includes(x) ? "solid" : ""}`} onClick={() => toggle(x)}>{x[0].toUpperCase() + x.slice(1)}</button>)}</span>],
            ["Syarat penerima", <input key="f" className={f} value={syarat} onChange={(e) => setSyarat(e.target.value)} aria-label="Syarat penerima" />],
            ["Skema pencairan", <input key="g" className={f} value={skema} onChange={(e) => setSkema(e.target.value)} aria-label="Skema pencairan" />],
          ].map(([a, el]) => <div key={a as string} className="row"><span className="t-head flex-none">{a}</span>{el}</div>)}
          <p className="t-sec m-4 mb-3">Plafon {idr(plafon)} adalah asumsi yang kamu tetapkan. Aplikasi tidak memegang uang.</p>
        </div>
        <aside className="card hero flex flex-col gap-2 p-5" aria-live="polite">
          <span className="t-sec">{simpan ? "Program tersimpan" : "Setelah disimpan"}</span>
          <h2 className="t-title m-0" style={{ fontSize: 20 }}>Kode program {kode}</h2>
          <div className="w-fit rounded-xl bg-white p-2"><QRCodeSVG value={`https://trytapak.com/kode/${kode}`} size={132} fgColor="#0B1F6B" aria-label={`QR kode ${kode}`} /></div>
          <p className="t-sec m-0">Satu QR untuk tiap RT. Pemilik masuk dengan kode ini.</p>
        </aside>
      </div>
    </DesktopShell>
  );
}
