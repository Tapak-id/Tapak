import { Hero, PrimaryLink, Screen } from "@/components/mobile";

export default function Page() {
  return (
    <Screen title="Serahkan ke pemilik" back="/pendamping" actions={<><button className="btn" type="button">Kirim tautan masuk</button><PrimaryLink href="/pendamping" outline>Kembali ke berkas</PrimaryLink></>}>
      <Hero center title="Berkas tersimpan" text="Rumah, RT 05. Pemilik sekarang perlu mengambilnya." />
      <div className="card"><div className="row"><span className="t-head">Telepon pemilik</span><span className="t-head">+62 8xx xxxx xxxx</span></div><div className="row"><span className="t-head">Pemilik masuk dengan</span><span className="t-head">Kode SMS</span></div></div>
      <p className="t-sec m-0">Pemilik memberi izin sendiri. Kamu hanya membantu.</p>
    </Screen>
  );
}
