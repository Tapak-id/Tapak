import { api } from "@/lib/api";
import { idr } from "@/lib/format";
import { ConsentList } from "@/components/ConsentList";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Pendanaan bertahap" };

export default async function Page() {
  const h = await api.getHouse("BR-0412");
  const total = h.stages.reduce((s, x) => s + x.costIdr, 0);
  return (
    <>
      <PageHeader eyebrow="Langkah 3" title="Pendanaan bertahap" lead="Setiap tahap punya lingkup dan biaya sendiri. Pendana membiayai satu tahap dalam satu waktu." />
      <ol className="space-y-3">
        {h.stages.map((s) => (
          <li key={s.key}>
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="max-w-xl">
                  <p className="font-bold">Tahap {s.order}. {s.title}</p>
                  <p className="mt-1 text-sm text-muted">{s.description}</p>
                  <p className="mt-1 text-xs text-muted">Acuan: {s.standard}. Estimasi berupa rentang AHSP, bukan penawaran tetap.</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">{idr(s.costIdr)}</p>
                  <Badge tone={s.order === 1 ? "clay" : "gray"}>{s.order === 1 ? "Didahulukan" : "Menyusul"}</Badge>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-right text-sm text-muted">Total tiga tahap: <strong className="text-ink">{idr(total)}</strong></p>
      <h2 className="mb-3 mt-8 text-lg font-bold">Izin akses pendana</h2>
      <ConsentList initial={h.consents} />
    </>
  );
}
