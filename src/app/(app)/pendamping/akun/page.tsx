import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { Hero, Screen, Tag } from "@/components/mobile";

export default function Page() {
  return (
    <Screen title="Akun" nav={<BottomNav />}>
      <Hero title="[Nama pendamping]" text="Pendamping, wilayah RT 05" />
      <div className="flex gap-2"><Tag>12 orang</Tag><Tag>3 draf</Tag></div>
      <div className="card">
        <div className="row"><span className="t-head">Bahasa</span><span className="t-sec">Indonesia</span></div>
        <Link href="/pendamping/cek" className="row"><span className="t-head">Pengecekan</span><span className="tag solid">2</span></Link>
        <div className="row"><span className="t-head">Bantuan dan pelatihan</span><span className="t-sec">Buka</span></div>
      </div>
      <div className="card"><Link href="/" className="row"><span className="t-head">Keluar</span></Link></div>
    </Screen>
  );
}
