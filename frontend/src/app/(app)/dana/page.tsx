"use client";
import { useEffect, useMemo, useState } from "react";
import { PrimaryLink, Screen } from "@/components/mobile";
import { programMenanggung } from "@/lib/engine/dana";
import { program, rab } from "@/lib/demo";
import { jt } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { api, homeId, LIVE, type Dana } from "@/lib/api";

type Baris = { order: number; nama: string; bawah: number; atas: number; lembaga: boolean };

const mid = (b: Baris) => Math.round((b.bawah + b.atas) / 2);

function bagi(baris: Baris[], plafon: number, perBulan: number) {
  let sisaPlafon = plafon;
  let kumBawah = 0;
  let kumAtas = 0;
  return baris.map((b) => {
    const total = mid(b);
    const dariLembaga = b.lembaga ? Math.min(total, sisaPlafon) : 0;
    sisaPlafon -= dariLembaga;
    const tabungan = total - dariLembaga;
    const bagian = total ? tabungan / total : 0;
    kumBawah += b.bawah * bagian;
    kumAtas += b.atas * bagian;
    const bulan = tabungan > 0 && perBulan > 0 ? [Math.ceil(kumBawah / perBulan), Math.ceil(kumAtas / perBulan)] : null;
    return { ...b, total, dariLembaga, tabungan, bulan };
  });
}

export default function Page() {
  const { j, set } = useJourney();
  const [dana, setDana] = useState<Dana | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (!id) return;
    const t = setTimeout(async () => {
      try {
        const lembaga = (await api.funders())[0];
        setDana(await api.putDana(id, { per_bulan: j.tabunganPerBulan, funder_id: lembaga?.id ?? null }));
        setGalat("");
      } catch { setGalat("Rencana dana belum bisa dihitung. Selesaikan rencana perbaikan dulu."); }
    }, 400);
    return () => clearTimeout(t);
  }, [j.tabunganPerBulan]);

  const { baris, plafon } = useMemo(() => {
    if (LIVE) {
      const asal = dana?.tahap ?? [];
      return { baris: asal.map((t): Baris => ({ order: t.order, nama: t.nama, bawah: t.bawah, atas: t.atas, lembaga: t.sumber === "lembaga" })), plafon: dana?.plafon ?? 0 };
    }
    return { baris: rab.map((t): Baris => ({ order: t.tahap, nama: t.nama, bawah: t.bawah, atas: t.atas, lembaga: programMenanggung(t.nama, program.pekerjaan) })), plafon: program.plafon };
  }, [dana]);

  const rows = bagi(baris, plafon, j.tabunganPerBulan);
  const total = rows.reduce((a, r) => a + r.total, 0);
  const dariLembaga = rows.reduce((a, r) => a + r.dariLembaga, 0);
  const tabungan = total - dariLembaga;
  const pctTabungan = total ? Math.round((tabungan / total) * 100) : 0;
  const nilai = (n: number) => (n / 1_000_000).toFixed(1).replace(".", ",");

  return (
    <Screen title="Rencana dana" back="/cek-lokasi" actions={<PrimaryLink href="/lembaga-cocok">Lanjut, cari lembaga</PrimaryLink>}>
      <p className="t-sec m-0">Dari total perkiraan, tengahnya {jt(total)}</p>
      {galat && <p role="alert" className="t-sec m-0">{galat}</p>}
      <div className="flex h-[52px] items-center rounded-full bg-white px-4 shadow-[var(--shadow)]" role="img" aria-label={`Tabungan ${pctTabungan}%, lembaga ${100 - pctTabungan}%`}>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-blue-soft">
          <div className="h-full bg-navy" style={{ width: `${pctTabungan}%` }} />
          <div className="h-full bg-blue" style={{ width: `${100 - pctTabungan}%` }} />
        </div>
      </div>
      <div className="card">
        {rows.map((r) => (
          <div key={r.order} className="row">
            <div className="flex flex-col">
              <span className="t-head">Tahap {r.order}</span>
              <span className="t-sec">
                {r.dariLembaga > 0 ? `Lembaga ${nilai(r.dariLembaga)}${r.tabungan > 0 ? ` · tabungan ${nilai(r.tabungan)}` : ""}`
                  : `Tabungan${r.bulan ? `, siap dalam ${r.bulan[0] === r.bulan[1] ? r.bulan[1] : `${r.bulan[0]}–${r.bulan[1]}`} bulan` : ""}`}
              </span>
            </div>
            <span className="t-head">{jt(r.total)}</span>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="row"><span className="flex items-center gap-3 t-head"><i className="size-3 rounded-full bg-navy" />Tabungan saya</span><span className="t-head">{jt(tabungan)}</span></div>
        <div className="row"><span className="flex items-center gap-3 t-head"><i className="size-3 rounded-full bg-blue" />Minta ke lembaga</span><span className="t-head">{jt(dariLembaga)}</span></div>
        <label className="row"><span className="t-head">Tabungan per bulan</span>
          <input className="w-32 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold" inputMode="numeric" aria-label="Tabungan per bulan, rupiah"
            value={j.tabunganPerBulan} onChange={(e) => set({ tabunganPerBulan: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></label>
      </div>
    </Screen>
  );
}
