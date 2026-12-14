import { PrimaryLink, Screen } from "@/components/mobile";
import { penetapan } from "@/lib/demo";
import { jt } from "@/lib/format";

export default function Page() {
  const t2 = penetapan.termin[1];
  return (
    <Screen title="Tahap 1 disetujui" back="/beranda" actions={<><PrimaryLink href="/riwayat">Lihat riwayat</PrimaryLink><PrimaryLink href="/beranda" outline>Ke Beranda</PrimaryLink></>}>
      <div className="card hero px-[18px] py-4"><span className="t-sec">Tanpa kunjungan ke rumah.</span><div className="t-title">Tahap 1 disetujui</div></div>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">Pencairan {t2.ke}</span><span className="t-sec">Dicairkan Lembaga Z</span></div><span className="t-head">{jt(t2.nominal)}</span></div>
        <div className="row"><span className="t-head">Berkasmu</span><span className="tag solid">Versi 2</span></div>
        <div className="row"><span className="t-head">Berikutnya</span><span className="t-head">Tahap 2</span></div>
      </div>
    </Screen>
  );
}
