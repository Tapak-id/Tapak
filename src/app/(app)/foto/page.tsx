"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { FotoGrid, TITIK } from "@/components/FotoGrid";
import { Hero, Screen } from "@/components/mobile";
import { useJourney } from "@/lib/journey";

const tips = ["Mundur supaya seluruh dinding atau plafon terlihat", "Pakai cahaya siang, jangan blitz", "Foto kabel dan bagian lembap dari dekat"];

export default function Page() {
  const { j } = useJourney();
  const router = useRouter();
  const n = TITIK.filter((_, i) => j.foto[`titik-${i}`]?.lolos).length;
  return (
    <Screen title="Tambah foto" back="/data" actions={<>
      <button className="btn" onClick={() => router.push("/dokumen")}>Lanjut, dokumen tanah</button>
      <button className="btn-o" onClick={() => router.push("/saran-ai")} disabled={n === 0}>Lihat saran AI</button>
    </>}>
      <Hero title="Langkah 2 dari 3, foto terpandu 6 titik" text="6 foto sudah ditambah. Tambah lagi jika bisa." />
      <FotoGrid />
      <div className="card">
        {tips.map((t) => <div key={t} className="row" style={{ minHeight: 48, justifyContent: "flex-start" }}><Check size={16} className="text-blue" aria-hidden />{t}</div>)}
      </div>
    </Screen>
  );
}
