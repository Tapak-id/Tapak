"use client";
import { BottomNav } from "@/components/BottomNav";
import { FotoGrid } from "@/components/FotoGrid";
import { Hero, Screen } from "@/components/mobile";

export default function Page() {
  return (
    <Screen title="Tambah foto" nav={<BottomNav />}>
      <Hero title="Foto terpandu 6 titik" text="Bantu pemilik mengambil foto. Pemilik tetap yang memberi izin." />
      <FotoGrid prefix="bantu" />
    </Screen>
  );
}
