import { PrimaryLink, Screen } from "@/components/mobile";
import { program } from "@/lib/demo";

export default function Page() {
  return (
    <Screen title="Belum didanai" back="/keputusan" actions={<><PrimaryLink href="/tambah-lembaga">Lihat lembaga lain</PrimaryLink><PrimaryLink href="/beranda" outline>Ke Beranda</PrimaryLink></>}>
      <div className="card hero px-[18px] py-3.5"><span className="t-sec">Keputusan {program.lembaga}</span><div className="t-title">Belum didanai</div><span className="t-sec">Kuota program sudah penuh.</span></div>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">Berkasmu</span><span className="t-sec">Izin ke {program.lembaga} bisa kamu cabut</span></div><span className="t-head">Tetap milikmu</span></div>
        <div className="row"><div className="flex flex-col"><span className="t-head">Pilihan</span><span className="t-sec">Atau mulai Tahap 1 dari tabungan</span></div><span className="t-head">Lembaga lain</span></div>
      </div>
    </Screen>
  );
}
