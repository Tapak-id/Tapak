"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PrimaryLink, Screen } from "@/components/mobile";
import { rentangJt } from "@/lib/format";
import { rab as rabContoh, rabTotal as totalContoh } from "@/lib/demo";
import { api, homeId, LIVE } from "@/lib/api";

const label = { keselamatan: "Dulu: keselamatan", kesehatan: "Berikutnya: kesehatan", kenyamanan: "Terakhir: kenyamanan" } as const;

type Baris = { tahap: number; nama: string; bawah: number; atas: number; kelompok: keyof typeof label; baris: unknown[] };

export default function Page() {
  const [rab, setRab] = useState<Baris[]>(LIVE ? [] : (rabContoh as unknown as Baris[]));
  const [rabTotal, setTotal] = useState(LIVE ? { bawah: 0, atas: 0 } : totalContoh);
  const [status, setStatus] = useState<"muat" | "kosong" | "siap">(LIVE ? "muat" : "siap");
  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (!id) { setStatus("kosong"); return; }
    api.home(id).then((h) => {
      if (!h.plan || h.plan.stages.length === 0) return setStatus("kosong");
      setRab(h.plan.stages.map((t) => ({ tahap: t.order, nama: t.name, bawah: t.cost_low, atas: t.cost_high, kelompok: t.group, baris: t.lines })));
      setTotal({ bawah: h.plan.total_low, atas: h.plan.total_high });
      setStatus("siap");
    }).catch(() => setStatus("kosong"));
  }, []);
  return (
    <Screen title="Rencana perbaikan" back="/beranda" actions={<>
      <PrimaryLink href="/rencana/1" outline>Lihat rincian biaya per tahap</PrimaryLink>
      <PrimaryLink href="/cek-lokasi" tour="lanjut">Lanjut, cek lokasi</PrimaryLink>
    </>}>
      {status === "muat" && <p className="t-sec m-0" aria-live="polite">Menyusun rencana...</p>}
      {status === "kosong" && <p className="t-sec m-0">Belum ada tahap perbaikan. Selesaikan data rumah, foto, dan saran AI dulu, atau rumahmu sudah memenuhi kriteria.</p>}
      <p className="t-sec m-0">Utamakan keselamatan. Tiap tahap sesuai uang yang ada.</p>
      {rab.map((t) => (
        <Link key={t.tahap} href={`/rencana/${t.tahap}`} className="card flex flex-col gap-1 px-[18px] py-3.5" data-tour={`tahap-${t.tahap}`}>
          <div className="flex items-center justify-between">
            <span className="t-head flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-sm text-white">{t.tahap}</span>{t.nama}</span>
            <span className="t-head whitespace-nowrap">{rentangJt(t.bawah, t.atas)}</span>
          </div>
          <span className="t-sec pl-10">{t.baris.length} pekerjaan</span>
          <span className="pl-10 text-sm font-semibold text-blue">{label[t.kelompok]}</span>
        </Link>
      ))}
      <div className="card hero flex items-center justify-between px-[18px] py-3.5" data-tour="total"><span className="t-head">Total perkiraan</span><span className="t-head">{rentangJt(rabTotal.bawah, rabTotal.atas)}</span></div>
      <p className="t-sec m-0">Bukan anggaran resmi. Dicek tukang atau ahli teknis.</p>
    </Screen>
  );
}
