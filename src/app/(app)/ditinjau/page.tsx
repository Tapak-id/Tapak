import { Check } from "lucide-react";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";

export default function Page() {
  return (
    <Screen title="Pengajuan ditinjau" back="/beranda" actions={<PrimaryLink href="/keputusan">Lihat keputusan</PrimaryLink>}>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">Diajukan</span><span className="t-sec">8 Des 2026</span></div><Check className="text-navy" aria-label="Selesai" /></div>
        <div className="row"><div className="flex flex-col"><span className="t-head">Ditinjau</span><span className="t-sec">Lembaga Z minta kelengkapan</span></div><span className="h-5 w-5 rounded-full bg-[#c9d6f2]" aria-label="Sedang berjalan" /></div>
      </div>
      <div className="card row"><div className="flex flex-col"><span className="t-head">Surat keterangan RT</span><span className="t-sec">Wajib untuk tanah warisan</span></div><Tag>Diminta</Tag></div>
      <button className="btn-o" type="button">Ambil foto surat</button>
    </Screen>
  );
}
