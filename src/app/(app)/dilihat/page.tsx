import { Hero, PrimaryLink, Screen } from "@/components/mobile";

const baris: [string, boolean][] = [["Foto atap", true], ["Ukuran rumah", true], ["Jenis dokumen tanah", true], ["Namamu", false], ["Alamat", false], ["Nomor telepon", false]];

export default function Page() {
  return (
    <Screen title="Lembaga Z" back="/berkas" actions={<PrimaryLink href="/berkas" outline>Cabut akses</PrimaryLink>}>
      <Hero title="Ini yang dilihat Lembaga Z." text="Tidak lebih." />
      <div className="card">{baris.map(([t, ya]) => <div key={t} className="row"><span className="t-head">{t}</span><span className={`tag ${ya ? "solid" : ""}`}>{ya ? "Bisa lihat" : "Tidak bisa lihat"}</span></div>)}</div>
    </Screen>
  );
}
