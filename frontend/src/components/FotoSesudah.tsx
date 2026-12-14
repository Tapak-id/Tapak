"use client";
import { Camera, Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { loadDrafts, saveDraft } from "@/lib/drafts";
import { checkLocation, type GeoPoint } from "@/lib/geo";
import { useJourney } from "@/lib/journey";

const CADANGAN: GeoPoint = { lat: -6.2441, lng: 106.8467, accuracyM: 8 }; // dipakai bila foto awal tanpa lokasi

function posisi(): Promise<GeoPoint | null> {
  return new Promise((res) => {
    if (!("geolocation" in navigator)) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy }), () => res(null), { enableHighAccuracy: true, timeout: 10000 });
  });
}

export function FotoSesudah({ tahap }: { tahap: string }) {
  const { j, set } = useJourney();
  const id = `sesudah-${tahap}`;
  const [url, setUrl] = useState("");
  const [awal, setAwal] = useState<GeoPoint | null>(null);
  const [pesan, setPesan] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const hasil = j.sesudah[id];

  useEffect(() => {
    let u = "";
    loadDrafts().then((l) => {
      const b = l.find((d) => d.id === "titik-1") ?? l.find((d) => d.id === "titik-0");
      if (b?.lat !== undefined && b.lng !== undefined) setAwal({ lat: b.lat, lng: b.lng, accuracyM: b.accuracyM ?? 20 });
      const s = l.find((d) => d.id === id);
      if (s) { u = URL.createObjectURL(s.blob); setUrl(u); }
    }).catch(() => {});
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id]);

  async function ambil(file?: File) {
    if (!file) return;
    const p = await posisi();
    await saveDraft({ id, blob: file, at: Date.now(), lat: p?.lat, lng: p?.lng, accuracyM: p?.accuracyM });
    setUrl(URL.createObjectURL(file));
    if (!p) { setPesan("Lokasi tidak terbaca. Foto akan dicek verifikator."); set({ sesudah: { ...j.sesudah, [id]: { jarakM: -1, lolos: false } } }); return; }
    const r = checkLocation(awal ?? CADANGAN, p);
    setPesan("");
    set({ sesudah: { ...j.sesudah, [id]: { jarakM: Math.round(r.distanceM), lolos: r.pass } } });
  }

  return (
    <div className="flex flex-col gap-3">
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { ambil(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="photo" style={{ aspectRatio: "4/3" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt="Foto sesudah" />}<span className="cap">Sesudah</span>
      </div>
      {hasil && (
        <div className="card row" aria-live="polite">
          <div className="flex flex-col"><span className="t-head">Lokasi foto</span><span className="t-sec">Batas 50 m</span></div>
          <span className={`tag ${hasil.lolos ? "solid" : ""}`}>{hasil.lolos ? <Check size={13} aria-hidden /> : <X size={13} aria-hidden />}{hasil.jarakM < 0 ? "Tanpa lokasi, dicek verifikator" : hasil.lolos ? `${hasil.jarakM} m dari foto awal` : "Lebih dari 50 m, dicek verifikator"}</span>
        </div>
      )}
      {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
      <button type="button" className="btn" onClick={() => input.current?.click()}><Camera size={18} aria-hidden />{url ? "Ganti foto sesudah" : "Tambah foto sesudah"}</button>
    </div>
  );
}
