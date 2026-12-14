import { api } from "@/lib/api";
import { idr } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Penyaringan rumah" };
const tone = { tinggi: "bad", sedang: "warn", rendah: "gray" } as const;

export default async function Page() {
  const list = await api.listHouseholds();
  return (
    <>
      <PageHeader eyebrow="01 Penyaringan" title="Rumah tangga terdaftar" lead="Semua rumah memakai satu format catatan standar. Nama, alamat, telepon, KTP, dan GPS tepat disamarkan." />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Daftar rumah tangga</caption>
          <thead className="bg-surface text-muted">
            <tr>
              {["Kode", "Pemilik", "Wilayah", "Prioritas", "Catatan", "Tanah", "Tahap 1", "Total"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <th scope="row" className="px-4 py-3 font-semibold">{r.id}</th>
                <td className="px-4 py-3">{r.alias}</td>
                <td className="px-4 py-3">{r.area}</td>
                <td className="px-4 py-3"><Badge tone={tone[r.priority]}>{r.priority}</Badge></td>
                <td className="px-4 py-3">{r.recordComplete ? <Badge tone="ok">Lengkap</Badge> : <Badge tone="warn">Belum lengkap</Badge>}</td>
                <td className="px-4 py-3">{r.tenureCleared ? <Badge tone="ok">Aman</Badge> : <Badge tone="bad">Perlu cek</Badge>}</td>
                <td className="px-4 py-3">{idr(r.stage1CostIdr)}</td>
                <td className="px-4 py-3">{idr(r.totalCostIdr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-3 text-sm text-muted">TAPAK tidak meranking atau menolak pemohon dan tidak membuat skor kredit. Prioritas berasal dari risiko keselamatan hasil penilaian.</p>
    </>
  );
}
