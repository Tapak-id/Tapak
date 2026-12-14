"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Screen, Tag } from "@/components/mobile";
import { api, ApiError, homeId, LIVE, setHomeId, toPayload } from "@/lib/api";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const p = j.profil;
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const up = (x: Partial<typeof p>) => set({ profil: { ...p, ...x } });
  const num = "w-24 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold";
  const txt = "w-44 rounded-xl border-0 bg-blue-soft px-3 py-2 text-right font-semibold";
  const posisi = () => new Promise<{ lat: number; lng: number; acc: number }>((res, rej) => {
    if (!("geolocation" in navigator)) return rej(new Error("Perangkat ini tidak punya GPS."));
    navigator.geolocation.getCurrentPosition((x) => res({ lat: x.coords.latitude, lng: x.coords.longitude, acc: x.coords.accuracy }), () => rej(new Error("Izinkan lokasi agar titik rumah tercatat.")), { enableHighAccuracy: true, timeout: 10000 });
  });
  const lanjut = async () => {
    if (!LIVE) return router.push("/foto");
    setBusy(true); setErr("");
    try {
      let id = homeId();
      if (!id) { const g = await posisi(); id = (await api.createHome({ label: "Rumah saya", address: "Alamat diisi saat pengajuan", lat: g.lat, lng: g.lng, accuracy_m: g.acc })).id; setHomeId(id); }
      await api.putProfile(id, toPayload(p, []));
      router.push("/foto");
    } catch (e) { setErr(e instanceof ApiError ? e.message : e instanceof Error ? e.message : "Gagal menyimpan."); }
    finally { setBusy(false); }
  };
  return (
    <Screen title="Data dasar rumah" back="/beranda" actions={<button className="btn" disabled={busy || p.penghuni < 1 || p.panjang <= 0 || p.lebar <= 0} onClick={lanjut}>Lanjut, foto rumah</button>}>
      <div className="flex items-center justify-between"><span className="t-sec">Langkah 1 dari 3</span><Tag>Boleh dibantu pendamping</Tag></div>
      <div className="card">
        <label className="row"><span className="t-head">Penghuni (orang)</span><input className={num} inputMode="numeric" value={p.penghuni} onChange={(e) => up({ penghuni: Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) })} /></label>
        <label className="row"><span className="t-head">Panjang rumah (m)</span><input className={num} inputMode="decimal" value={p.panjang} onChange={(e) => { const v = Number(e.target.value.replace(",", ".")) || 0; up({ panjang: v, ukuran: v * p.lebar }); }} /></label>
        <label className="row"><span className="t-head">Lebar rumah (m)</span><input className={num} inputMode="decimal" value={p.lebar} onChange={(e) => { const v = Number(e.target.value.replace(",", ".")) || 0; up({ lebar: v, ukuran: p.panjang * v }); }} /></label>
        <label className="row"><span className="t-head">Bahan atap</span><select className={txt} value={p.bahanAtap} onChange={(e) => up({ bahanAtap: e.target.value })}>{["Seng", "Genteng", "Asbes", "Rumbia"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="row"><span className="t-head">Status tanah</span><select className={txt} value={p.statusTanah} onChange={(e) => up({ statusTanah: e.target.value })}>{["SHM", "AJB", "Warisan (girik)", "Warisan, belum dipecah", "Lainnya"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="row"><span className="t-head">Air bersih</span><select className={txt} value={p.air} onChange={(e) => up({ air: e.target.value })}>{["Ledeng", "Sumur", "Air galon", "Sumur tetangga"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="row"><span className="t-head">Jamban</span><select className={txt} value={p.jamban} onChange={(e) => up({ jamban: e.target.value })}>{["Belum ada tangki", "Leher angsa + septik", "Tidak punya, numpang"].map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>
      {err && <p role="alert" className="t-sec m-0">{err}</p>}
      <p className="t-sec m-0">Isian ini dipakai untuk menyusun rencana perbaikan. Tidak dibagikan sebelum kamu mengizinkan.</p>
    </Screen>
  );
}
