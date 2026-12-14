import { Card, PageHeader, Stat } from "@/components/ui";

export const metadata = { title: "Laporan dampak" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="05 Laporan" title="Laporan dampak" lead="Hasil dan pengeluaran dirangkum otomatis. Angka di bawah adalah model simulasi, belum hasil pilot." />
      <Card>
        <div className="grid gap-6 sm:grid-cols-3">
          <Stat value="53,3%" label="lebih rendah biaya awal (model BR-0412)" />
          <Stat value="Rp316,4 rb" label="target biaya verifikasi langsung" />
          <Stat value="Rp600 rb" label="pembanding 3 kunjungan manual" />
        </div>
        <div className="mt-6 flex gap-2">
          <a href="#" className="tap inline-flex items-center rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white" aria-disabled="true">Unduh PDF</a>
          <a href="#" className="tap inline-flex items-center rounded-xl border border-line px-5 py-2 text-sm font-semibold" aria-disabled="true">Unduh CSV</a>
        </div>
      </Card>
    </>
  );
}
