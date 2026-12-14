"use client";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Hero, Screen, Seg } from "@/components/mobile";

const orang = [
  { id: "BR-0142", nama: "Rumah, RT 05", tgl: "22 Nov", st: "Sudah dicek" }, { id: "BR-0138", nama: "Rumah, RT 02", tgl: "21 Nov", st: "Sudah dicek" },
  { id: "BR-0131", nama: "Rumah, RT 07", tgl: "19 Nov", st: "Terdata" }, { id: "BR-0127", nama: "Rumah, RT 03", tgl: "17 Nov", st: "Sudah dicek" },
  { id: "BR-0119", nama: "Rumah, RT 01", tgl: "15 Nov", st: "Terdata" },
];

export default function Page() {
  const [q, setQ] = useState(""); const [f, setF] = useState("Semua");
  const list = orang.filter((o) => (o.nama + o.id).toLowerCase().includes(q.toLowerCase()) && (f === "Semua" || (f === "Tersimpan" && o.st === "Sudah dicek") || (f === "Draf" && o.st === "Terdata")));
  return (
    <Screen title="Orang yang saya bantu" nav={<BottomNav />} actions={<Link href="/data" className="btn"><Plus size={18} aria-hidden />Bantu seseorang</Link>}>
      <div className="relative"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text2" aria-hidden /><input className="field pl-11" placeholder="Cari nama atau kode" aria-label="Cari" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Seg items={["Semua", "Draf", "Tersimpan"]} value={f} onChange={setF} />
      {list.length === 0 ? <Hero center title="Belum ada" text="Bantu seseorang menambah rumahnya agar tampil di sini." /> : (
        <ul className="card m-0 list-none p-0">
          {list.map((o) => <li key={o.id}><Link href={`/pendamping/${o.id}`} className="row"><div className="flex flex-col"><span className="t-head">{o.nama}</span><span className="t-sec">{o.id}, {o.tgl}</span></div><span className={`tag ${o.st === "Terdata" ? "" : "solid"}`}>{o.st}</span></Link></li>)}
        </ul>
      )}
    </Screen>
  );
}
