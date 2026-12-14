import Link from "next/link";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { Mascot } from "@/components/Mascot";

export default function Page() {
  return (
    <Screen brand actions={<><PrimaryLink href="/rencana" outline>Rencana perbaikan dan biaya</PrimaryLink><PrimaryLink href="/pdf">Unduh PDF</PrimaryLink></>}>
      <div className="card hero flex items-center gap-3 px-[18px] py-3.5"><Mascot size={48} /><div className="flex flex-col"><span className="t-head">Diperbarui 7 Des 2026</span><span className="t-sec">Berkas ini kamu yang pegang.</span></div></div>
      <div className="card px-[18px] py-3"><div className="flex items-center justify-between"><span className="t-head">Rumah, RT 05</span><Tag>Dicek</Tag></div><p className="t-sec m-0">Versi 1, diperbarui oleh kamu. Foto, ukuran, dan jenis dokumen tanah. Bukan keputusan layak atau tidak.</p></div>
      <div className="flex items-center justify-between"><span className="t-head">Siapa yang boleh melihat</span><Link href="/riwayat" className="text-sm font-semibold text-blue">Riwayat</Link></div>
      <div className="card">
        <div className="row"><span className="t-head">Lembaga Z</span><button className="btn-s" type="button">Cabut</button></div>
        <div className="row"><span className="t-head">Lembaga B</span><button className="btn-s fill" type="button">Izinkan</button></div>
      </div>
      <Link href="/tambah-lembaga" className="text-sm font-semibold text-blue">Tambah lembaga</Link>
    </Screen>
  );
}
