import Link from "next/link";
import { notFound } from "next/navigation";
import { Mascot } from "@/components/Mascot";
import { DesktopShell } from "@/components/desktop";
import rows from "@/mock/laporan-program.json";
import { versi } from "@/lib/demo";
import { jt } from "@/lib/format";

export function generateStaticParams() { return (rows as { id_berkas: string }[]).map((r) => ({ id: r.id_berkas })); }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = (rows as Record<string, string>[]).find((x) => x.id_berkas === id);
  if (!r) notFound();
  const n = (x: string) => Number(x) || 0;
  return (
    <DesktopShell title={<span className="flex items-center gap-3"><Link href="/lembaga/laporan" aria-label="Kembali" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-base shadow-[var(--shadow)]">‹</Link>Laporan hasil {r.id_berkas}</span>} action={<Link href="/lembaga/berkas" className="dbtn">Kembali ke berkas</Link>}>
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">{["Sebelum", "Sesudah"].map((c) => <div key={c} className="photo" style={{ aspectRatio: "4/3" }}><span className="cap">{c}</span></div>)}</div>
          <div className="card">{[["Tahap", n(r.tahap_selesai) ? `${r.tahap_selesai} selesai` : "Belum mulai"], ["Didanai", n(r.nominal_didanai_rp) ? jt(n(r.nominal_didanai_rp)) : "-"], ["Perkiraan tahap", `${jt(n(r.rentang_bawah_rp))}–${jt(n(r.rentang_atas_rp))}`], ["Dana terpakai", n(r.realisasi_rp) ? jt(n(r.realisasi_rp)) : "-"]].map(([a, b]) => <div key={a} className="row"><span className="t-head">{a}</span><b>{b}</b></div>)}</div>
          <p className="t-sec m-0">Laporan ini menunjukkan apa yang dikerjakan pemilik dengan dananya. Bukan keputusan layak atau tidak.</p>
        </div>
        <aside className="card hero flex flex-col gap-3 p-5"><div className="flex items-center gap-3"><Mascot size={40} /><h2 className="t-head m-0">Versi</h2></div>
          <div className="card">{versi.slice(0, 3).reverse().map((v) => <div key={v.v} className="row"><span className="t-head">Versi {v.v}</span><span className="t-sec">{v.tanggal}</span></div>)}</div>
          <p className="t-sec m-0">Kamu melihat ini karena pemilik mengizinkan. Pemilik bisa mencabutnya kapan saja.</p></aside>
      </div>
    </DesktopShell>
  );
}
