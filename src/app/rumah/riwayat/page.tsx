import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Riwayat renovasi" };

export default async function Page() {
  const h = await api.getHouse("BR-0412");
  return (
    <>
      <PageHeader eyebrow="Langkah 5" title="Riwayat renovasi" lead="Setiap perubahan tercatat dengan waktu dan pelakunya. Catatan ini milik Anda dan bisa dipakai ulang untuk pendana berikutnya." />
      <ol className="space-y-3">
        {[...h.history].reverse().map((e) => (
          <li key={e.id}>
            <Card>
              <div className="flex flex-wrap justify-between gap-2">
                <p className="font-bold">{e.title}</p>
                <time className="text-sm text-muted" dateTime={e.at}>{e.at}</time>
              </div>
              <p className="mt-1 text-sm">{e.detail}</p>
              <p className="mt-1 text-xs text-muted">Oleh: {e.actor}</p>
            </Card>
          </li>
        ))}
      </ol>
      <Card className="mt-6 bg-brand-soft">
        <p className="text-sm">Pengingat pemeliharaan: periksa atap setiap Oktober sebelum musim hujan.</p>
      </Card>
    </>
  );
}
