import Link from "next/link";
import { PrimaryLink, Screen } from "@/components/mobile";
import { rentangJt } from "@/lib/format";
import { rab, rabTotal } from "@/lib/demo";

const label = { keselamatan: "Dulu: keselamatan", kesehatan: "Berikutnya: kesehatan", kenyamanan: "Terakhir: kenyamanan" } as const;

export default function Page() {
  return (
    <Screen title="Rencana perbaikan" back="/beranda" actions={<>
      <PrimaryLink href="/rencana/1" outline>Lihat rincian biaya per tahap</PrimaryLink>
      <PrimaryLink href="/cek-lokasi">Lanjut, cek lokasi</PrimaryLink>
    </>}>
      <p className="t-sec m-0">Utamakan keselamatan. Tiap tahap sesuai uang yang ada.</p>
      {rab.map((t) => (
        <Link key={t.tahap} href={`/rencana/${t.tahap}`} className="card flex flex-col gap-1 px-[18px] py-3.5">
          <div className="flex items-center justify-between">
            <span className="t-head flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-sm text-white">{t.tahap}</span>{t.nama}</span>
            <span className="t-head whitespace-nowrap">{rentangJt(t.bawah, t.atas)}</span>
          </div>
          <span className="t-sec pl-10">{t.baris.length} pekerjaan</span>
          <span className="pl-10 text-sm font-semibold text-blue">{label[t.kelompok]}</span>
        </Link>
      ))}
      <div className="card hero flex items-center justify-between px-[18px] py-3.5"><span className="t-head">Total perkiraan</span><span className="t-head">{rentangJt(rabTotal.bawah, rabTotal.atas)}</span></div>
      <p className="t-sec m-0">Bukan anggaran resmi. Dicek tukang atau ahli teknis.</p>
    </Screen>
  );
}
