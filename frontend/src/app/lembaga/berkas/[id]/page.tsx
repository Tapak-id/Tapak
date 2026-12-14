import Link from "next/link";
import { notFound } from "next/navigation";
import { Mascot } from "@/components/Mascot";
import { DesktopShell } from "@/components/desktop";
import { daftarBerkas, versi } from "@/lib/demo";

export function generateStaticParams() { return daftarBerkas.map((b) => ({ id: b.id })); }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = daftarBerkas.find((x) => x.id === id);
  if (!b) notFound();
  const dim = [["Dokumentasi", "Terdata"], ["Rencana perbaikan", "Disusun"], ["Pendanaan", b.status === "Didanai" ? "Didanai" : "Belum"], ["Pengerjaan", b.status === "Didanai" ? "Tahap 1 selesai" : "Belum mulai"]];
  return (
    <DesktopShell title={<span className="flex items-center gap-3"><Link href="/lembaga/berkas" aria-label="Kembali" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-base shadow-[var(--shadow)]">‹</Link>{b.nama}<span className="tag">Dicek</span></span>} action={<Link href="/lembaga/pengajuan" className="dbtn">Tinjau pengajuan</Link>}>
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">{["Dalam", "Luar", "Dok. tanah"].map((c) => <div key={c} className="photo" style={{ aspectRatio: "4/3" }}><span className="cap">{c}</span></div>)}</div>
          <div className="card">{[["Bahan atap", b.bahanAtap, "Dikonfirmasi"], ["Dokumen tanah", b.dokumenTanah, "Sedang"], ["Ukuran rumah", "36 m²", "Dikonfirmasi"]].map(([a, v, t]) => <div key={a} className="row"><span className="t-head">{a}</span><span className="flex items-center gap-3"><b>{v}</b><span className="tag solid">{t}</span></span></div>)}</div>
          <div className="card">{dim.map(([a, t]) => <div key={a} className="row"><span className="t-head">{a}</span><span className="tag">{t}</span></div>)}</div>
          <p className="t-sec m-0">Dokumentasi awal dari pemilik, bukan keputusan layak atau tidak dan bukan pengganti survei.</p>
        </div>
        <aside className="card hero flex flex-col gap-3 p-5"><div className="flex items-center gap-3"><Mascot size={40} /><h2 className="t-head m-0">Versi</h2></div>
          <div className="card">{[...versi].slice(0, 2).reverse().map((v) => <div key={v.v} className="row"><span className="t-head">Versi {v.v}</span><span className="t-sec">{v.tanggal}</span></div>)}</div>
          <Link href="/lembaga/permintaan" className="dbtn">Minta pembaruan</Link></aside>
      </div>
    </DesktopShell>
  );
}
