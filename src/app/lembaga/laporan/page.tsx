import Link from "next/link";
import { DesktopShell, Stat } from "@/components/desktop";
import rows from "@/mock/laporan-program.json";
import { jt } from "@/lib/format";

type R = { id_berkas: string; rt: string; dokumentasi: string; pengajuan_diterima: string; didanai: string; nominal_didanai_rp: string; realisasi_rp: string; rentang_bawah_rp: string; rentang_atas_rp: string; tahap_selesai: string; lama_pengerjaan_hari: string; disurvei_sampel: string };

export default function Page() {
  const d = rows as R[];
  const n = (x: string) => Number(x) || 0;
  const didanai = d.filter((r) => r.didanai === "ya");
  const dalam = didanai.filter((r) => n(r.realisasi_rp) >= n(r.rentang_bawah_rp) && n(r.realisasi_rp) <= n(r.rentang_atas_rp));
  const hari = didanai.map((r) => n(r.lama_pengerjaan_hari)).filter(Boolean);
  const sum = (k: keyof R) => d.reduce((a, r) => a + n(r[k]), 0);
  const stat: [string, string | number][] = [
    ["Rumah", d.length], ["Berkas lengkap", d.filter((r) => r.dokumentasi === "lengkap").length], ["Diterima", d.filter((r) => r.pengajuan_diterima === "ya").length], ["Didanai", didanai.length],
    ["Dana, realisasi", `${jt(sum("nominal_didanai_rp"))}, ${jt(sum("realisasi_rp"))}`], ["Realisasi dalam rentang", `${dalam.length} dari ${didanai.length}`],
    ["Rata-rata pengerjaan", `${hari.length ? Math.round(hari.reduce((a, b) => a + b, 0) / hari.length) : 0} hari`], ["Disurvei", d.filter((r) => r.disurvei_sampel === "ya").length],
  ];
  return (
    <DesktopShell title="Laporan program" action={<span className="flex gap-2"><a className="dbtn" href="#" aria-disabled>Unduh PDF</a><a className="dbtn o" href="#" aria-disabled>Unduh CSV</a></span>}>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">{stat.map(([a, b]) => <Stat key={a} label={a} value={b} />)}</div>
      <div className="card" role="table">
        <div className="tr th" role="row" style={{ gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr" }}>{["Rumah", "Berkas", "Pengerjaan", "Didanai", "Realisasi"].map((h) => <span key={h}>{h}</span>)}</div>
        {d.slice(0, 12).map((r) => <Link key={r.id_berkas} href={`/lembaga/laporan/${r.id_berkas}`} role="row" className="tr" style={{ gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr" }}><b>{r.id_berkas}</b><span>{r.dokumentasi === "lengkap" ? "Lengkap" : "Belum"}</span><span>{n(r.tahap_selesai) ? `Tahap ${r.tahap_selesai}` : "Belum mulai"}</span><span>{n(r.nominal_didanai_rp) ? jt(n(r.nominal_didanai_rp)) : "-"}</span><span>{n(r.realisasi_rp) ? jt(n(r.realisasi_rp)) : "-"}</span></Link>)}
      </div>
      <p className="t-sec mt-3">Data contoh. Laporan menunjukkan apa yang dikerjakan pemilik dengan dananya.</p>
    </DesktopShell>
  );
}
