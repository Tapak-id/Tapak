import { VerifyForm } from "@/components/VerifyForm";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Verifikasi perbaikan" };

const checks = [
  "Jarak ditambah akurasi kedua foto ≤ 50 m",
  "Waktu server setelah persetujuan dana tahap",
  "Panduan kamera menyelaraskan sudut atap yang sama",
  "Sidik foto mencegah foto ganda",
  "Foto dari galeri atau tanpa lokasi masuk audit manual",
];

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Langkah 4" title="Verifikasi perbaikan" lead="Bukti selesai dicek sebelum tahap berikutnya didanai. Sistem hanya mengarahkan tinjauan, keputusan akhir tetap pada manusia." />
      <VerifyForm baseline={{ lat: -6.2441, lng: 106.8467, accuracyM: 8 }} />
      <Card className="mt-4">
        <h2 className="font-bold">Lima pemeriksaan foto</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
          {checks.map((c) => <li key={c}>{c}</li>)}
        </ol>
      </Card>
    </>
  );
}
