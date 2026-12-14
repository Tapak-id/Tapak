import Link from "next/link";
import { notFound } from "next/navigation";
import { PrimaryLink, Screen } from "@/components/mobile";
import { rab } from "@/lib/demo";
import { idr, rentangJt } from "@/lib/format";

export function generateStaticParams() { return rab.map((t) => ({ tahap: String(t.tahap) })); }

export default async function Page({ params }: { params: Promise<{ tahap: string }> }) {
  const { tahap } = await params;
  const t = rab.find((x) => String(x.tahap) === tahap);
  if (!t) notFound();
  return (
    <Screen title="Rincian biaya" back="/rencana" actions={<PrimaryLink href="/rencana">Kembali ke rencana</PrimaryLink>}>
      <nav className="flex gap-2" aria-label="Pilih tahap">
        {rab.map((x) => <Link key={x.tahap} href={`/rencana/${x.tahap}`} className={`tag ${x.tahap === t.tahap ? "solid" : ""}`} style={{ height: 36, padding: "0 16px", fontSize: 14 }}>Tahap {x.tahap}</Link>)}
      </nav>
      <h2 className="t-head m-0">Tahap {t.tahap}: {t.nama}</h2>
      <div className="card">
        {t.baris.map((b) => (
          <div key={b.kode} className="row">
            <div className="flex flex-col"><span className="t-head">{b.uraian}</span><span className="t-sec">{b.volBawah === b.volAtas ? b.volBawah : `${b.volBawah}–${b.volAtas}`} {b.satuan}</span></div>
            <span className="t-head whitespace-nowrap">{rentangJt(b.jumlahBawah, b.jumlahAtas)}</span>
          </div>
        ))}
      </div>
      <div className="card hero flex items-center justify-between px-[18px] py-3.5"><span className="t-head">Rentang tahap {t.tahap}</span><span className="t-head" style={{ fontSize: 18 }}>{rentangJt(t.bawah, t.atas)}</span></div>
      <div className="card px-[18px] py-3.5">
        <h3 className="t-head m-0">Dari mana angka ini?</h3>
        <p className="t-sec m-0 mt-1">Takaran dari pedoman harga satuan Kementerian PUPR. Harga dari daftar harga pemda atau survei toko ({idr(t.bawah)} sampai {idr(t.atas)}). Hasilnya rentang, bukan harga pasti.</p>
      </div>
    </Screen>
  );
}
