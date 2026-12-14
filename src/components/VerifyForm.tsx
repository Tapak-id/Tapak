"use client";
import { useState } from "react";
import { checkLocation, MAX_DISTANCE_M } from "@/lib/geo";
import { Badge, Card } from "./ui";

type P = { lat: number; lng: number; accuracyM: number };

export function VerifyForm({ baseline }: { baseline: P }) {
  const [proof, setProof] = useState<P | null>(null);
  const [msg, setMsg] = useState("");

  const capture = () => {
    setMsg("");
    if (!("geolocation" in navigator)) return setMsg("Perangkat tidak mendukung lokasi. Foto akan diaudit manual.");
    navigator.geolocation.getCurrentPosition(
      (p) => setProof({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy }),
      () => setMsg("Lokasi tidak bisa dibaca. Foto akan diaudit manual."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const demo = () => setProof({ lat: baseline.lat + 0.00012, lng: baseline.lng + 0.00008, accuracyM: 9 });
  const r = proof ? checkLocation(baseline, proof) : null;

  return (
    <Card>
      <h2 className="font-bold">Cek lokasi foto bukti</h2>
      <p className="mt-1 text-sm text-muted">Foto selesai harus diambil dalam {MAX_DISTANCE_M} m dari foto awal. Jarak ditambah akurasi GPS kedua foto tidak boleh melebihi batas.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={capture} className="tap rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Ambil lokasi sekarang</button>
        <button type="button" onClick={demo} className="tap rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:bg-surface">Isi contoh</button>
      </div>
      {msg && <p role="alert" className="mt-3 text-sm text-warn">{msg}</p>}
      {r && (
        <div className="mt-4 rounded-xl bg-surface p-4" aria-live="polite">
          <p className="text-sm">Jarak <strong>{r.distanceM.toFixed(1)} m</strong> + akurasi ({baseline.accuracyM} + {proof!.accuracyM.toFixed(0)} m) = <strong>{r.budgetM.toFixed(1)} m</strong></p>
          <div className="mt-2">{r.pass ? <Badge tone="ok">Lolos otomatis</Badge> : <Badge tone="warn">Lebih dari 50 m: masuk audit</Badge>}</div>
        </div>
      )}
    </Card>
  );
}
