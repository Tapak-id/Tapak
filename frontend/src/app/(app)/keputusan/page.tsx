"use client";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { penetapan } from "@/lib/demo";
import { jt } from "@/lib/format";
import { api, homeId, LIVE, type Application } from "@/lib/api";

export default function Page() {
  const [a, setA] = useState<Application | null>(null);
  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (id) api.homeApplications(id).then((r) => setA(r[0] ?? null)).catch(() => setA(null));
  }, []);

  if (LIVE) {
    const putus = a?.status === "didanai" || a?.status === "ditolak";
    return (
      <Screen title="Keputusan pendanaan" back="/beranda" actions={a?.status === "didanai" ? <PrimaryLink href="/serah-terima">Lanjut, catat dana diterima</PrimaryLink> : <PrimaryLink href="/beranda" outline>Kembali ke beranda</PrimaryLink>}>
        {!a && <p className="t-sec m-0">Belum ada pengajuan.</p>}
        {a && <>
          <div className="card">
            {[["Diajukan", true], ["Ditinjau", a.status !== "diajukan"], ["Diputuskan", !!putus]].map(([t, ok]) => (
              <div key={String(t)} className="row"><span className="t-head">{t}</span>{ok ? <Check className="text-navy" aria-label="Selesai" /> : <span className="h-5 w-5 rounded-full bg-[#c9d6f2]" aria-label="Belum" />}</div>
            ))}
          </div>
          {!putus && <p className="t-sec m-0">Belum diputuskan oleh {a.lembaga}. Kamu akan diberi tahu.</p>}
          {a.status === "ditolak" && <div className="card row"><div className="flex flex-col"><span className="t-head">Pengajuan tidak disetujui</span><span className="t-sec">{a.catatan}</span></div></div>}
          {a.status === "didanai" && <>
            <div className="card hero px-[18px] py-3.5"><span className="t-sec">Didanai, {a.termin.map((t) => `Tahap ${t.tahap}`).join(" dan ")}</span><div className="t-title">{jt(a.total_didanai ?? 0)}</div></div>
            <div className="card">
              {a.termin.map((t) => <div key={t.id} className="row"><div className="flex flex-col"><span className="t-head">Pencairan {t.ke}</span><span className="t-sec">{t.syarat === "langsung" ? "Cair langsung" : "Cair setelah tahap sebelumnya disetujui"}</span></div><span className="t-head">{jt(t.nominal)}</span></div>)}
              {a.tahap_tidak_didanai.map((n) => <div key={n.tahap} className="row"><div className="flex flex-col"><span className="t-head">Tahap {n.tahap}</span><span className="t-sec">Dari tabunganmu</span></div><Tag>Tidak didanai</Tag></div>)}
            </div>
          </>}
        </>}
      </Screen>
    );
  }
  return (
    <Screen title="Keputusan pendanaan" back="/beranda" actions={<PrimaryLink href="/serah-terima">Lanjut, catat dana diterima</PrimaryLink>}>
      <div className="card">
        {["Diajukan", "Ditinjau", "Diputuskan"].map((t) => <div key={t} className="row"><span className="t-head">{t}</span><Check className="text-navy" aria-label="Selesai" /></div>)}
      </div>
      <div className="card hero px-[18px] py-3.5" data-tour="didanai"><span className="t-sec">Didanai, {penetapan.termin.map((t) => `Tahap ${t.tahap}`).join(" dan ")}</span><div className="t-title">{jt(penetapan.nominal)}</div></div>
      <div className="card">
        {penetapan.termin.map((t) => (
          <div key={t.ke} className="row"><div className="flex flex-col"><span className="t-head">Pencairan {t.ke}</span><span className="t-sec">{t.syarat === "langsung" ? "Cair langsung" : "Cair setelah tahap sebelumnya disetujui"}</span></div><span className="t-head">{jt(t.nominal)}</span></div>
        ))}
        <div className="row"><div className="flex flex-col"><span className="t-head">Tahap {penetapan.tidakDidanai.tahap}</span><span className="t-sec">Dari tabunganmu</span></div><Tag>Tidak didanai</Tag></div>
      </div>
    </Screen>
  );
}
