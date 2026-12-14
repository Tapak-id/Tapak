import { FileUp } from "lucide-react";
import { PrimaryLink, Screen } from "@/components/mobile";
import { penetapan } from "@/lib/demo";
import { idr } from "@/lib/format";

export default function Page() {
  const t = penetapan.termin[0];
  return (
    <Screen title="Serah terima dana" back="/keputusan" actions={<PrimaryLink href="/belanja">Simpan serah terima</PrimaryLink>}>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">Pencairan {t.ke}</span><span className="t-sec">Dari Lembaga Z</span></div></div>
        <div className="row"><span className="t-head">Jumlah diterima</span><span className="t-head">{idr(t.nominal)}</span></div>
        <div className="row"><span className="t-head">Tanggal</span><span className="t-head">{penetapan.tanggal}</span></div>
      </div>
      <div className="card row"><div className="flex items-center gap-3"><FileUp aria-hidden /><span className="t-head">Foto bukti transfer</span></div><button className="btn-s" type="button">Ganti foto</button></div>
      <p className="t-sec m-0">Transfer terjadi di luar aplikasi. Aplikasi tidak memegang uang.</p>
    </Screen>
  );
}
