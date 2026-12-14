"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { Row, Screen } from "@/components/mobile";
import { useState } from "react";
import { program } from "@/lib/demo";
import { api, ApiError, homeId, LIVE } from "@/lib/api";
import { useJourney } from "@/lib/journey";

const dibagi = [["kondisiFoto", "Berkas kondisi dan foto"], ["rencana", "Rencana dan daftar biaya"], ["tanahTabungan", "Status tanah, tabungan, riwayat bantuan"]] as const;

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const wajib = j.bagikan.kondisiFoto && j.bagikan.rencana;
  const [pesan, setPesan] = useState("");
  const nama = LIVE ? j.lembagaNama || "lembaga" : program.lembaga;
  const ajukan = async () => {
    if (!LIVE) return router.push("/ditinjau");
    const id = homeId();
    if (!id || !j.lembagaId) return setPesan("Pilih lembaga dulu.");
    try { await api.apply(id, { funder_id: j.lembagaId, stage_orders: j.tahapDiajukan, bagikan: j.bagikan }); router.push("/ditinjau"); }
    catch (e) { if (e instanceof ApiError && e.status === 409) return router.push("/ditinjau"); setPesan(e instanceof ApiError ? e.message : "Pengajuan gagal."); }
  };
  return (
    <Screen title={`Ajukan ke ${nama}`} back="/lembaga-cocok" actions={<>
      <button className="btn" data-tour="izinkan" disabled={!wajib} onClick={ajukan}>Izinkan dan ajukan</button>
      <button className="btn-o" onClick={() => router.push("/beranda")}>Batal</button>
    </>}>
      {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
      <h2 className="t-head m-0">Yang dibagikan</h2>
      <div className="card" data-tour="dibagi">
        {dibagi.map(([k, t]) => (
          <button key={k} type="button" role="checkbox" aria-checked={j.bagikan[k]} className="row w-full border-0 bg-transparent text-left" onClick={() => set({ bagikan: { ...j.bagikan, [k]: !j.bagikan[k] } })}>
            <span className="t-head">{t}</span>{j.bagikan[k] && <Check size={18} className="text-blue" aria-label="Dibagikan" />}
          </button>
        ))}
      </div>
      <h2 className="t-head m-0">Yang tidak dibagikan</h2>
      <div className="card">{["Nomor HP", "Alamat lengkap", "Titik GPS persis"].map((x) => <Row key={x} title={x} right={<span className="t-sec">Tertutup</span>} />)}
        <Row title="Masa berlaku" sub="Bisa dicabut kapan saja" right={<span className="t-head">6 bulan</span>} /></div>
    </Screen>
  );
}
