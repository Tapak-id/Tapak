"use client";
import { use } from "react";
import { FotoSesudah } from "@/components/FotoSesudah";
import { FotoTahap } from "@/components/live/FotoTahap";
import { LIVE } from "@/lib/api";
import { Hero, PrimaryLink, Screen } from "@/components/mobile";
import { rab } from "@/lib/demo";

export default function Page({ params }: { params: Promise<{ n: string }> }) {
  const { n } = use(params);
  const t = rab.find((x) => String(x.tahap) === n);
  return (
    <Screen title={`Tahap ${n}`} back="/beranda" actions={<><PrimaryLink href="/kirim">Lanjut, kirim untuk persetujuan</PrimaryLink><PrimaryLink href="/beranda" outline>Nanti</PrimaryLink></>}>
      <Hero title={`Tahap ${n} selesai.`} text={`${t?.nama ?? ""}. Tambah foto di tempat yang sama.`} />
      {LIVE ? <FotoTahap order={Number(n)} /> : <FotoSesudah tahap={n} />}
      <div className="card">
        <div className="row" style={{ minHeight: 48 }}>Ikuti bingkai kuning dari foto awal supaya sudutnya sama</div>
        <div className="row" style={{ minHeight: 48 }}>Cahaya siang, seluruh area terlihat</div>
      </div>
      <p className="t-sec m-0">Berkasmu menjadi Versi 2 setelah tahap disetujui. Lembaga yang kamu izinkan melihat laporan singkat.</p>
    </Screen>
  );
}
