import { DesktopShell } from "@/components/desktop";
import audit from "@/mock/audit.json";

export default function Page() {
  const d = audit as { waktu: string; pelaku: string; peran: string; aksi: string; objek: string }[];
  const tgl = (s: string) => new Date(s).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  return (
    <DesktopShell title="Riwayat akses">
      <div className="card max-w-3xl" role="table">
        <div className="tr th" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1fr" }}>{["Siapa", "Apa", "Kapan"].map((h) => <span key={h}>{h}</span>)}</div>
        {d.map((x, i) => <div key={i} className="tr" role="row" style={{ gridTemplateColumns: "1fr 1.4fr 1fr" }}><b>{x.pelaku}</b><span>{x.aksi.replace(/_/g, " ")} {x.objek}</span><span>{tgl(x.waktu)}</span></div>)}
      </div>
      <p className="t-sec mt-3">Pemilik bisa melihat riwayat ini untuk berkas mereka.</p>
    </DesktopShell>
  );
}
