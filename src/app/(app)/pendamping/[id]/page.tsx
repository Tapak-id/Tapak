import Link from "next/link";
import { Screen } from "@/components/mobile";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Screen title="Rumah, RT 05" back="/pendamping" actions={<><Link href="/foto" className="btn">Tambah versi baru</Link><Link href={`/pendamping/${id}/serahkan`} className="btn-o">Serahkan ke pemilik</Link></>}>
      <div className="grid grid-cols-3 gap-2">{["Dalam", "Dalam", "Dok. tanah"].map((c, i) => <div key={i} className="photo"><span className="cap">{c}</span></div>)}</div>
      <div className="card">{[["Status", "Sudah dicek"], ["Bahan atap", "Seng"], ["Dokumen tanah", "Girik"], ["Versi", "1, 7 Des"]].map(([a, b]) => <div key={a} className="row"><span className="t-head">{a}</span><span className="t-head">{b}</span></div>)}</div>
      <p className="t-sec m-0">Dipegang pemilik. Lembaga Z dan C bisa melihatnya. Kode berkas {id}.</p>
    </Screen>
  );
}
