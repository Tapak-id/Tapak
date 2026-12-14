import { BottomNav } from "@/components/BottomNav";
import { Hero, Screen } from "@/components/mobile";

export default function Page() {
  return (
    <Screen title="Pengecekan" back="/pendamping/akun" nav={<BottomNav />}>
      <Hero title="2 pemilik meminta pengecekan." text="Kunjungi dan cek tiap rumah." />
      <div className="card">{[["Rumah, RT 05", "Foto atap baru", "27 Nov"], ["Rumah, RT 02", "Dokumen tanah", "20 Nov"]].map(([a, b, c]) => <div key={a} className="row"><div className="flex flex-col"><span className="t-head">{a}</span><span className="t-sec">{b}. Pemilik meminta pada {c}</span></div><span className="tag">Belum</span></div>)}</div>
      <p className="t-sec m-0">Kamu hanya melihat pengecekan jika pemilik memintanya.</p>
    </Screen>
  );
}
