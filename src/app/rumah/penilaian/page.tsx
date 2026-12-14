import { PhotoGuide } from "@/components/PhotoGuide";
import { ButtonLink, PageHeader } from "@/components/ui";

export const metadata = { title: "Penilaian rumah" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Langkah 1" title="Penilaian rumah" lead="Ambil enam foto sesuai panduan. Foto pertama menjadi dasar catatan renovasi rumah Anda." />
      <PhotoGuide />
      <div className="mt-6"><ButtonLink href="/rumah/hasil-ai">Lihat hasil penilaian</ButtonLink></div>
    </>
  );
}
