import { Check } from "lucide-react";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { penetapan } from "@/lib/demo";
import { jt } from "@/lib/format";

export default function Page() {
  return (
    <Screen title="Keputusan pendanaan" back="/beranda" actions={<PrimaryLink href="/serah-terima">Lanjut, catat dana diterima</PrimaryLink>}>
      <div className="card">
        {["Diajukan", "Ditinjau", "Diputuskan"].map((t) => <div key={t} className="row"><span className="t-head">{t}</span><Check className="text-navy" aria-label="Selesai" /></div>)}
      </div>
      <div className="card hero px-[18px] py-3.5"><span className="t-sec">Didanai, {penetapan.termin.map((t) => `Tahap ${t.tahap}`).join(" dan ")}</span><div className="t-title">{jt(penetapan.nominal)}</div></div>
      <div className="card">
        {penetapan.termin.map((t) => (
          <div key={t.ke} className="row"><div className="flex flex-col"><span className="t-head">Pencairan {t.ke}</span><span className="t-sec">{t.syarat === "langsung" ? "Cair langsung" : "Cair setelah tahap sebelumnya disetujui"}</span></div><span className="t-head">{jt(t.nominal)}</span></div>
        ))}
        <div className="row"><div className="flex flex-col"><span className="t-head">Tahap {penetapan.tidakDidanai.tahap}</span><span className="t-sec">Dari tabunganmu</span></div><Tag>Tidak didanai</Tag></div>
      </div>
    </Screen>
  );
}
