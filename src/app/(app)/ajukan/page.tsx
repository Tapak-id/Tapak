"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { Row, Screen } from "@/components/mobile";
import { program } from "@/lib/demo";
import { useJourney } from "@/lib/journey";

const dibagi = [["kondisiFoto", "Berkas kondisi dan foto"], ["rencana", "Rencana dan daftar biaya"], ["tanahTabungan", "Status tanah, tabungan, riwayat bantuan"]] as const;

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const wajib = j.bagikan.kondisiFoto && j.bagikan.rencana;
  return (
    <Screen title={`Ajukan ke ${program.lembaga}`} back="/lembaga-cocok" actions={<>
      <button className="btn" disabled={!wajib} onClick={() => router.push("/ditinjau")}>Izinkan dan ajukan</button>
      <button className="btn-o" onClick={() => router.push("/beranda")}>Batal</button>
    </>}>
      <h2 className="t-head m-0">Yang dibagikan</h2>
      <div className="card">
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
