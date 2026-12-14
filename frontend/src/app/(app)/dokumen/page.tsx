"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { FotoGrid } from "@/components/FotoGrid";
import { DokumenUnggah } from "@/components/live/DokumenUnggah";
import { LIVE } from "@/lib/api";
import { Hero, Screen } from "@/components/mobile";

export default function Page() {
  const router = useRouter();
  return (
    <Screen title="Berkas baru" back="/foto" actions={<>
      <button className="btn" onClick={() => router.push("/saran-ai")}>Lanjut, saran AI</button>
      <button className="btn-o" onClick={() => router.push("/beranda")}>Nanti</button>
    </>}>
      <Hero title="Langkah 3 dari 3, dokumen tanah" text="Kami hanya menyimpan jenisnya, bukan nomornya." />
      {LIVE ? <DokumenUnggah /> : <FotoGrid prefix="dokumen" slots={["Dalam", "Luar", "Dokumen tanah"]} />}
      <div className="card"><div className="row" style={{ justifyContent: "flex-start" }}><Check size={16} className="text-blue" aria-hidden />Tampilkan satu halaman penuh, datar di atas meja</div></div>
    </Screen>
  );
}
