import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Pemantauan renovasi" };

export default async function Page() {
  const h = await api.getHouse("BR-0412");
  return (
    <>
      <PageHeader eyebrow="04 Pemantauan" title="Progres, biaya, dan bukti" lead="Audit acak 15% pada penyelesaian. Foto yang lewat 50 m atau dari galeri masuk audit." />
      <ul className="space-y-3">
        {h.stages.map((s) => (
          <li key={s.key}>
            <Card className="flex items-center justify-between gap-3">
              <p className="font-semibold">Tahap {s.order}. {s.title}</p>
              <Badge tone="gray">Belum dimulai</Badge>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
