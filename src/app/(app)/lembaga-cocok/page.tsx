import { PrimaryLink, Screen } from "@/components/mobile";
import { bulanMenabung, programMenanggung } from "@/lib/engine/dana";
import { program, rab } from "@/lib/demo";

export default function Page() {
  const sisa = rab.filter((t) => !programMenanggung(t.nama, program.pekerjaan)).reduce((a, t) => a + t.atas, 0);
  return (
    <Screen title="Lembaga yang cocok" back="/dana" actions={<><PrimaryLink href="/ajukan">Ajukan ke {program.lembaga}</PrimaryLink><PrimaryLink href="/tambah-lembaga" outline>Lihat semua lembaga</PrimaryLink></>}>
      <div className="card hero px-[18px] py-3.5"><span className="t-sec">Dari tabunganmu yang kamu isi</span><div className="t-title" style={{ fontSize: 20 }}>Tahap 3 siap dalam {bulanMenabung(sisa, 250_000)} bulan</div></div>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">{program.lembaga}</span><span className="t-sec">Zakat · jenis pekerjaan: {program.pekerjaan.join(", ")}</span></div><span className="tag solid">Cocok</span></div>
        <div className="row"><div className="flex flex-col"><span className="t-head">Program Bedah Rumah</span><span className="t-sec">Pemda</span></div><span className="tag">Perlu cek status tanah</span></div>
      </div>
      <p className="t-sec m-0">Kredit bank tidak ditampilkan karena belum ada sertifikat tanah.</p>
    </Screen>
  );
}
