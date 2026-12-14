import { api } from "@/lib/api";
import { idr } from "@/lib/format";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Ringkasan rumah" };

export default async function Page() {
  const h = await api.getHouse("BR-0412");
  const total = h.stages.reduce((s, x) => s + x.costIdr, 0);
  const first = h.stages[0].costIdr;
  const saving = Math.round((1 - first / total) * 1000) / 10;
  return (
    <>
      <PageHeader eyebrow={h.id} title={h.ownerAlias} lead={`${h.area} · ${h.sizeM2} m² · ${h.tenure}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-muted">Biaya semua tahap</p><p className="mt-1 text-2xl font-bold">{idr(total)}</p></Card>
        <Card><p className="text-sm text-muted">Mulai dengan Tahap 1</p><p className="mt-1 text-2xl font-bold text-brand">{idr(first)}</p></Card>
        <Card><p className="text-sm text-muted">Lebih hemat di awal</p><p className="mt-1 text-2xl font-bold text-clay">{saving.toString().replace(".", ",")}%</p></Card>
      </div>
      <h2 className="mb-3 mt-8 text-lg font-bold">Tiga tahap perbaikan</h2>
      <ol className="space-y-3">
        {h.stages.map((s) => (
          <li key={s.key}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">Tahap {s.order}. {s.title}</p>
                <p className="text-sm text-muted">{s.standard}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{idr(s.costIdr)}</span>
                <Badge tone="gray">Direncanakan</Badge>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex gap-3">
        <ButtonLink href="/rumah/penilaian">Lanjut penilaian</ButtonLink>
        <ButtonLink href="/rumah/pendanaan" variant="ghost">Lihat pendanaan</ButtonLink>
      </div>
    </>
  );
}
