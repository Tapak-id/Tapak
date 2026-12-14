"use client";
import { PrimaryLink, Screen } from "@/components/mobile";
import { bulanMenabung, kekurangan, programMenanggung } from "@/lib/engine/dana";
import { program, rab, rabTotal } from "@/lib/demo";
import { jt, rentangJt } from "@/lib/format";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const tahapLembaga = rab.filter((t) => programMenanggung(t.nama, program.pekerjaan));
  const diajukan = tahapLembaga.reduce((a, t) => a + t.atas, 0);
  const tutup = kekurangan(diajukan, program.plafon);
  const sisa = rab.filter((t) => !tahapLembaga.includes(t));
  const butuhTabungan = sisa.reduce((a, t) => a + t.atas, 0) + tutup;
  const bulan = bulanMenabung(butuhTabungan, j.tabunganPerBulan);
  const pct = Math.min(100, Math.round((program.plafon / rabTotal.atas) * 100));
  return (
    <Screen title="Rencana dana" back="/cek-lokasi" actions={<PrimaryLink href="/lembaga-cocok">Lanjut, cari lembaga</PrimaryLink>}>
      <p className="t-sec m-0">Dari total perkiraan {rentangJt(rabTotal.bawah, rabTotal.atas)}, tinggal yang perlu dicari.</p>
      <div className="h-3 overflow-hidden rounded-full bg-white shadow-[var(--shadow)]" role="img" aria-label={`${pct}% dari perkiraan atas bisa ditanggung program`}>
        <div className="h-full bg-blue" style={{ width: `${pct}%` }} />
      </div>
      <div className="card">
        {rab.map((t) => {
          const l = tahapLembaga.includes(t);
          return <div key={t.tahap} className="row"><div className="flex flex-col"><span className="t-head">Tahap {t.tahap}</span><span className="t-sec">{l ? "Lembaga" : "Tabungan"}</span></div><span className="t-head">{rentangJt(t.bawah, t.atas)}</span></div>;
        })}
      </div>
      <div className="card">
        <label className="row"><span className="t-head">Tabungan per bulan</span>
          <input className="w-32 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label="Tabungan per bulan, rupiah"
            value={j.tabunganPerBulan} onChange={(e) => set({ tabunganPerBulan: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></label>
        <div className="row"><span className="t-head">Minta ke lembaga</span><span className="t-head">{jt(Math.min(diajukan, program.plafon))}</span></div>
        <div className="row"><span className="t-head">Tabungan perlu</span><span className="t-head">{jt(butuhTabungan)}</span></div>
        <div className="row"><span className="t-head">Siap dalam</span><span className="t-head">{Number.isFinite(bulan) ? `${bulan} bulan` : "isi tabungan"}</span></div>
      </div>
    </Screen>
  );
}
