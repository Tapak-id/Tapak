import { Hero, PrimaryLink, Screen } from "@/components/mobile";

export default function Page() {
  return (
    <Screen title="Permintaan pembaruan" back="/beranda" actions={<><PrimaryLink href="/tahap/1">Setujui</PrimaryLink><PrimaryLink href="/beranda" outline>Tolak</PrimaryLink></>}>
      <Hero title="Lembaga Z minta pembaruan." text="Kamu yang memutuskan lanjut atau tidak." />
      <div className="card">
        {[["Dari", "Lembaga Z"], ["Berkas", "Rumah, RT 05"], ["Diminta pada", "12 Jan 2027"], ["Mereka meminta", "Foto atap baru"]].map(([a, b]) => <div key={a} className="row"><span className="t-head">{a}</span><span className="t-head">{b}</span></div>)}
      </div>
      <p className="t-sec m-0">Kamu bisa menambah foto sendiri atau minta bantuan pendamping. Tidak ada yang berubah sebelum kamu setuju.</p>
    </Screen>
  );
}
