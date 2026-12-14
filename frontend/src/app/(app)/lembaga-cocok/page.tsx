"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PrimaryLink, Screen } from "@/components/mobile";
import { bulanMenabung, programMenanggung } from "@/lib/engine/dana";
import { program, rab } from "@/lib/demo";
import { api, ApiError, homeId, LIVE, type Match } from "@/lib/api";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const [daftar, setDaftar] = useState<Match[] | null>(null);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (!id) return;
    api.matches(id, j.tabunganPerBulan).then(setDaftar).catch((e) => setPesan(e instanceof ApiError ? e.message : "Gagal memuat lembaga."));
  }, [j.tabunganPerBulan]);

  if (LIVE) {
    const urut = [...(daftar ?? [])].sort((a, b) => Number(b.cocok) - Number(a.cocok));
    const terbaik = urut.find((m) => m.cocok);
    const pilih = () => {
      if (!terbaik) return;
      set({ lembagaId: terbaik.funder_id, lembagaNama: terbaik.lembaga, tahapDiajukan: [...terbaik.tahap_ditanggung] });
      router.push("/ajukan");
    };
    return (
      <Screen title="Lembaga yang cocok" back="/dana" actions={<>
        {terbaik ? <button className="btn" onClick={pilih}>Ajukan ke {terbaik.lembaga}</button> : <button className="btn" disabled>Belum ada lembaga yang cocok</button>}
        <PrimaryLink href="/tambah-lembaga" outline>Lihat semua lembaga</PrimaryLink>
      </>}>
        {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
        {terbaik && terbaik.tahap_tidak_ditanggung.length > 0 && (
          <div className="card hero px-[18px] py-3.5"><span className="t-sec">Dari tabunganmu yang kamu isi</span>
            <div className="t-title" style={{ fontSize: 20 }}>Tahap {terbaik.tahap_tidak_ditanggung.join(" dan ")} siap dalam {terbaik.bulan_menabung ?? "?"} bulan</div></div>
        )}
        <div className="card">
          {urut.map((m) => (
            <div key={m.funder_id} className="row">
              <div className="flex flex-col"><span className="t-head">{m.lembaga}</span><span className="t-sec">{m.program} · tahap ditanggung: {m.tahap_ditanggung.length ? m.tahap_ditanggung.join(", ") : "tidak ada"}</span></div>
              <span className={`tag ${m.cocok ? "solid" : ""}`}>{m.cocok ? "Cocok" : m.perlu_cek.length ? `Perlu cek ${m.perlu_cek[0]}` : "Kurang cocok"}</span>
            </div>
          ))}
          {daftar && daftar.length === 0 && <div className="row"><span className="t-sec">Belum ada program yang terbuka.</span></div>}
        </div>
        <p className="t-sec m-0">Kredit bank tidak ditampilkan jika tanah belum bersertifikat.</p>
      </Screen>
    );
  }

  const sisa = rab.filter((t) => !programMenanggung(t.nama, program.pekerjaan)).reduce((a, t) => a + t.atas, 0);
  return (
    <Screen title="Lembaga yang cocok" back="/dana" actions={<><PrimaryLink href="/ajukan" tour="ajukan">Ajukan ke {program.lembaga}</PrimaryLink><PrimaryLink href="/tambah-lembaga" outline>Lihat semua lembaga</PrimaryLink></>}>
      <div className="card hero px-[18px] py-3.5" data-tour="info"><span className="t-sec">Dari tabunganmu yang kamu isi</span><div className="t-title" style={{ fontSize: 20 }}>Tahap 3 siap dalam {bulanMenabung(sisa, 250_000)} bulan</div></div>
      <div className="card">
        <div className="row"><div className="flex flex-col"><span className="t-head">{program.lembaga}</span><span className="t-sec">Zakat · jenis pekerjaan: {program.pekerjaan.join(", ")}</span></div><span className="tag solid">Cocok</span></div>
        <div className="row"><div className="flex flex-col"><span className="t-head">Program Bedah Rumah</span><span className="t-sec">Pemda</span></div><span className="tag">Perlu cek status tanah</span></div>
      </div>
      <p className="t-sec m-0">Kredit bank tidak ditampilkan karena belum ada sertifikat tanah.</p>
    </Screen>
  );
}
