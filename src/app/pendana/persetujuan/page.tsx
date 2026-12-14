import { api } from "@/lib/api";
import { idr } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Persetujuan dana" };

export default async function Page() {
  const h = await api.getHouse("BR-0412");
  const s = h.stages[0];
  return (
    <>
      <PageHeader eyebrow="03 Persetujuan" title="Tinjau sebelum menyetujui" lead="Kondisi, estimasi, dan temuan terlihat dalam satu catatan sebelum dana tahap disetujui. Dana dibayarkan langsung oleh pendana, TAPAK tidak memegang uang." />
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-clay">{h.id}</p>
            <p className="text-lg font-bold">Tahap {s.order}. {s.title}</p>
            <p className="mt-1 max-w-xl text-sm text-muted">{s.description}</p>
          </div>
          <div className="text-right"><p className="text-xl font-bold">{idr(s.costIdr)}</p><Badge tone="warn">Menunggu persetujuan</Badge></div>
        </div>
        <ul className="mt-4 space-y-1 text-sm">
          <li>Catatan awal: 6 foto terverifikasi.</li>
          <li>Temuan struktur ditinjau insinyur sipil.</li>
          <li>Tiga penawaran pembanding dilampirkan oleh tim perbaikan.</li>
        </ul>
        <div className="mt-5 flex gap-2">
          <button type="button" className="tap rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Setujui Tahap 1</button>
          <button type="button" className="tap rounded-xl border border-line px-5 py-2 text-sm font-semibold hover:bg-surface">Minta revisi</button>
        </div>
      </Card>
    </>
  );
}
