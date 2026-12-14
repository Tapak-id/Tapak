"use client";
import { useEffect, useState } from "react";
import { PrimaryLink, Screen, Tag } from "@/components/mobile";
import { versi as contoh } from "@/lib/demo";
import { api, homeId, LIVE } from "@/lib/api";

const tampil = (t: string) => (/^\d{4}-/.test(t) ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : t);

type V = { v: number; tanggal: string; pemicu: string; status: string };

export default function Page() {
  const [live, setLive] = useState<V[]>([]);
  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (id) api.versions(id).then(setLive).catch(() => setLive([]));
  }, []);
  const versi = LIVE ? live : contoh;
  return (
    <Screen title="Riwayat" back="/beranda" actions={<PrimaryLink href="/berkas" outline>Kembali ke berkas</PrimaryLink>}>
      <h2 className="t-head m-0">Versi</h2>
      <ol className="card m-0 list-none p-0">
        {[...versi].reverse().map((v) => (
          <li key={v.v} className="row"><div className="flex flex-col"><span className="t-head">Versi {v.v}</span><span className="t-sec">{tampil(v.tanggal)} · {v.pemicu}</span></div>{v.status && <Tag>{v.status.split(";")[0].split(":").pop()?.trim()}</Tag>}</li>
        ))}
        {versi.length === 0 && <li className="row"><span className="t-sec">Belum ada versi.</span></li>}
      </ol>
      <h2 className="t-head m-0">Siapa yang melihat</h2>
      <div className="card"><div className="row"><div className="flex flex-col"><span className="t-head">Lembaga yang kamu beri izin</span><span className="t-sec">Melihat versi terbaru yang kamu izinkan</span></div></div></div>
      <p className="t-sec m-0">Versi lama tidak dihapus.</p>
    </Screen>
  );
}
