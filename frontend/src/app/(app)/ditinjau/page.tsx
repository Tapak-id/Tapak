"use client";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { api, homeId, LIVE, type Application } from "@/lib/api";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "");

export default function Page() {
  const [a, setA] = useState<Application | null>(null);
  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (id) api.homeApplications(id).then((r) => setA(r[0] ?? null)).catch(() => setA(null));
  }, []);

  if (LIVE) {
    const putus = a && (a.status === "didanai" || a.status === "ditolak");
    return (
      <Screen title="Pengajuan ditinjau" back="/beranda" actions={<PrimaryLink href="/keputusan">Lihat keputusan</PrimaryLink>}>
        {!a ? <p className="t-sec m-0">Belum ada pengajuan.</p> : <>
          <div className="card">
            <div className="row"><div className="flex flex-col"><span className="t-head">Diajukan</span><span className="t-sec">{tgl(a.diajukan)} · {a.lembaga}</span></div><Check className="text-navy" aria-label="Selesai" /></div>
            <div className="row"><div className="flex flex-col"><span className="t-head">Ditinjau</span><span className="t-sec">{a.status === "perlu_kelengkapan" ? `${a.lembaga} minta kelengkapan` : putus ? "Selesai ditinjau" : "Menunggu lembaga"}</span></div>
              {putus ? <Check className="text-navy" aria-label="Selesai" /> : <span className="h-5 w-5 rounded-full bg-[#c9d6f2]" aria-label="Sedang berjalan" />}</div>
          </div>
          {a.status === "perlu_kelengkapan" && <div className="card row"><div className="flex flex-col"><span className="t-head">Permintaan lembaga</span><span className="t-sec">{a.catatan}</span></div><Tag>Diminta</Tag></div>}
        </>}
      </Screen>
    );
  }
  return (
    <Screen title="Pengajuan ditinjau" back="/beranda" actions={<PrimaryLink href="/keputusan" tour="lihat-keputusan">Lihat keputusan</PrimaryLink>}>
      <div className="card" data-tour="status">
        <div className="row"><div className="flex flex-col"><span className="t-head">Diajukan</span><span className="t-sec">8 Des 2026</span></div><Check className="text-navy" aria-label="Selesai" /></div>
        <div className="row"><div className="flex flex-col"><span className="t-head">Ditinjau</span><span className="t-sec">Lembaga Z minta kelengkapan</span></div><span className="h-5 w-5 rounded-full bg-[#c9d6f2]" aria-label="Sedang berjalan" /></div>
      </div>
      <div className="card row"><div className="flex flex-col"><span className="t-head">Surat keterangan RT</span><span className="t-sec">Wajib untuk tanah warisan</span></div><Tag>Diminta</Tag></div>
      <button className="btn-o" type="button">Ambil foto surat</button>
    </Screen>
  );
}
