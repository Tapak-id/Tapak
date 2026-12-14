import { Check } from "lucide-react";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { override } from "@/lib/demo";

export default function Page() {
  return (
    <Screen title="Cek lokasi" back="/rencana" actions={<PrimaryLink href="/dana">Lanjut ke rencana dana</PrimaryLink>}>
      <div className="flex items-center justify-between"><span className="t-sec">Tahap 1, atap</span><Tag>Opsional</Tag></div>
      <div className="card">
        <div className="row"><span className="t-head">Dicek oleh</span><span className="t-sec">Bersama pendamping · tukang lokal</span></div>
        <div className="row"><span className="t-head">Temuan</span><span className="t-sec">Usuk jadi {override.M03.volAtas} batang</span></div>
        <div className="row"><span className="t-head">Kabel</span><span className="t-sec">Pekerjaan keselamatan, perlu tukang listrik</span></div>
      </div>
      <div className="card row">
        <div className="flex flex-col"><span className="t-head">Rencana</span><span className="t-sec">Penasihat teknis meninjau sampel</span></div>
        <span className="tag solid"><Check size={13} aria-hidden />Terverifikasi</span>
      </div>
      <p className="t-sec m-0">Pekerjaan keselamatan wajib dicek tukang di lokasi sebelum dikerjakan. Hasil cek mengubah volume di daftar belanja.</p>
    </Screen>
  );
}
