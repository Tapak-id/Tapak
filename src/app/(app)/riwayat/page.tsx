import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { versi } from "@/lib/demo";

export default function Page() {
  return (
    <Screen title="Riwayat" back="/beranda" actions={<PrimaryLink href="/berkas" outline>Kembali ke berkas</PrimaryLink>}>
      <h2 className="t-head m-0">Versi</h2>
      <ol className="card m-0 list-none p-0">
        {[...versi].reverse().map((v) => (
          <li key={v.v} className="row"><div className="flex flex-col"><span className="t-head">Versi {v.v}</span><span className="t-sec">{v.tanggal} · {v.pemicu}</span></div><Tag>{v.status.split(";")[0].split(":").pop()?.trim()}</Tag></li>
        ))}
      </ol>
      <h2 className="t-head m-0">Siapa yang melihat</h2>
      <div className="card"><div className="row"><div className="flex flex-col"><span className="t-head">Lembaga Z</span><span className="t-sec">Melihat versi terbaru yang kamu izinkan</span></div></div></div>
      <p className="t-sec m-0">Versi lama tidak dihapus.</p>
    </Screen>
  );
}
