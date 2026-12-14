import { api } from "@/lib/api";
import { routeByConfidence } from "@/lib/confidence";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Hasil penilaian AI" };

// Skor keyakinan tidak ditampilkan ke pemilik; hanya disimpan untuk audit.
// >= 0,75: "AI melihat ..." | 0,50-0,74: pertanyaan | < 0,50: tidak ditampilkan (dicek tukang di lokasi)
export default async function Page() {
  const h = await api.getHouse("BR-0412");
  const sure = h.findings.filter((f) => routeByConfidence(f.confidence, f.structural) === "confirm");
  const ask = h.findings.filter((f) => routeByConfidence(f.confidence, f.structural) === "helper_review");
  const hidden = h.findings.length - sure.length - ask.length;
  return (
    <>
      <PageHeader eyebrow="Langkah 2" title="Cek saran AI" lead="Anda yang memutuskan. Pilih Ya, Ubah, atau Isi sendiri untuk tiap saran. Setelah lengkap, terbentuk Berkas Rumah versi 1." />
      <ul className="space-y-3">
        {sure.map((f) => (
          <li key={f.id}>
            <Card>
              <p className="font-semibold">AI melihat: {f.label.toLowerCase()}.</p>
              <Actions />
            </Card>
          </li>
        ))}
        {ask.map((f) => (
          <li key={f.id}>
            <Card>
              <p className="font-semibold">AI kurang yakin, mohon dicek: {f.label.toLowerCase()}?</p>
              <Actions />
            </Card>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <Card className="mt-6 bg-brand-soft">
          <p className="text-sm">Ada bagian yang perlu dicek langsung oleh tukang lokal di rumah Anda. Hasilnya masuk ke rencana perbaikan.</p>
        </Card>
      )}
    </>
  );
}

function Actions() {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {["Ya, benar", "Ubah", "Isi sendiri"].map((t, i) => (
        <button key={t} type="button" className={`tap rounded-xl px-4 py-2 text-sm font-semibold ${i === 0 ? "bg-brand text-white hover:bg-brand-dark" : "border border-line hover:bg-surface"}`}>{t}</button>
      ))}
    </div>
  );
}
