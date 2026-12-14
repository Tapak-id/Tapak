import { api } from "@/lib/api";
import { idr } from "@/lib/format";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Program pendanaan" };

export default async function Page() {
  const list = await api.listPrograms();
  return (
    <>
      <PageHeader eyebrow="02 Program" title="Program pendanaan" lead="Atur anggaran, kriteria kelayakan, dan prioritas tahap." />
      {list.map((p) => {
        const pct = Math.round((p.usedIdr / p.budgetIdr) * 100);
        return (
          <Card key={p.id}>
            <p className="font-bold">{p.name}</p>
            <p className="text-sm text-muted">{p.funder}</p>
            <div className="mt-4">
              <div className="flex justify-between text-sm"><span>Terpakai {idr(p.usedIdr)}</span><span>Anggaran {idr(p.budgetIdr)}</span></div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Anggaran terpakai">
                <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <h2 className="mb-1 mt-5 text-sm font-bold">Kriteria</h2>
            <ul className="list-disc pl-5 text-sm">{p.criteria.map((c) => <li key={c}>{c}</li>)}</ul>
          </Card>
        );
      })}
    </>
  );
}
