"use client";
import { useState } from "react";
import { PrimaryLink, Screen } from "@/components/mobile";

const daftar = [["Lembaga D", "Kredit rumah"], ["Lembaga E", "Kredit rumah"], ["Lembaga F", "Perbaikan rumah"]];

export default function Page() {
  const [ok, setOk] = useState<string[]>([]);
  return (
    <Screen title="Tambah lembaga" back="/berkas" actions={<PrimaryLink href="/berkas" outline>Selesai</PrimaryLink>}>
      <p className="t-sec m-0">Pilih siapa yang boleh melihat berkas ini.</p>
      <div className="card">
        {daftar.map(([n, s]) => (
          <div key={n} className="row"><div className="flex flex-col"><span className="t-head">{n}</span><span className="t-sec">{s}</span></div>
            <button type="button" className={`btn-s ${ok.includes(n) ? "" : "fill"}`} onClick={() => setOk((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x, n]))}>{ok.includes(n) ? "Diizinkan" : "Izinkan"}</button></div>
        ))}
      </div>
      <p className="t-sec m-0">Lembaga hanya melihat versi terbaru setelah kamu mengizinkan.</p>
    </Screen>
  );
}
