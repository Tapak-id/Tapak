"use client";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, homeId, KIND, LIVE } from "@/lib/api";
import { deleteDraft, loadDrafts, saveDraft } from "@/lib/drafts";
import { cekKualitas, rataTerang } from "@/lib/engine/foto";
import { useJourney } from "@/lib/journey";

export const TITIK = ["Tampak depan", "Atap dari dalam", "Dinding belakang", "Lantai", "Dapur", "Kamar mandi"];

async function terang(file: File) {
  const bmp = await createImageBitmap(file);
  const c = document.createElement("canvas"); c.width = 64; c.height = 64;
  const ctx = c.getContext("2d")!; ctx.drawImage(bmp, 0, 0, 64, 64);
  return rataTerang(ctx.getImageData(0, 0, 64, 64).data);
}

function lokasi() {
  return new Promise<{ lat?: number; lng?: number; accuracyM?: number }>((res) => {
    if (!("geolocation" in navigator)) return res({});
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy }), () => res({}), { enableHighAccuracy: true, timeout: 8000 });
  });
}

const PENDING = "tapak-foto-tertunda";
const pending = (): string[] => { try { return JSON.parse(localStorage.getItem(PENDING) ?? "[]"); } catch { return []; } };
const setPending = (l: string[]) => { try { localStorage.setItem(PENDING, JSON.stringify(l)); } catch { /* abaikan */ } };

type Draft = Awaited<ReturnType<typeof loadDrafts>>[number];
const kindOf = (id: string) => KIND[Number(id.split("-")[1])];

async function kirim(d: Draft, offline: boolean) {
  const hid = homeId();
  const kind = kindOf(d.id);
  if (!hid || !kind) return null;
  return api.uploadPhoto(hid, { kind, file: d.blob, lat: d.lat, lng: d.lng, accuracyM: d.accuracyM, takenAt: d.at, clientId: `${hid}-${d.id}-${d.at}`, offline });
}

export function FotoGrid({ prefix = "titik", slots = TITIK, wajibLokasi }: { prefix?: string; slots?: string[]; wajibLokasi?: boolean }) {
  const { j, set } = useJourney();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [aktif, setAktif] = useState<string | null>(null);

  useEffect(() => {
    let dead = false; const made: string[] = [];
    loadDrafts().then((list) => {
      if (dead) return;
      const m: Record<string, string> = {};
      for (const d of list) if (d.id.startsWith(prefix)) { const u = URL.createObjectURL(d.blob); m[d.id] = u; made.push(u); }
      setUrls(m);
      if (LIVE && prefix === "titik" && navigator.onLine) {
        const tertunda = pending();
        Promise.all(list.filter((d) => tertunda.includes(d.id)).map((d) => kirim(d, true).then(() => d.id).catch(() => null)))
          .then((ok) => setPending(tertunda.filter((id) => !ok.includes(id))));
      }
    }).catch(() => {});
    return () => { dead = true; made.forEach(URL.revokeObjectURL); };
  }, [prefix]);

  async function pilih(file?: File) {
    if (!file || !aktif) return;
    setPesan("");
    if (file.size > 10 * 1024 * 1024) return setPesan("Ukuran foto maksimal 10 MB.");
    const t = await terang(file);
    const k = cekKualitas(t);
    if (!k.lolos) { setPesan(k.pesan); set({ foto: { ...j.foto, [aktif]: { lolos: false, terang: t } } }); return; }
    const loc = j.izin.lokasiFoto || wajibLokasi ? await lokasi() : {};
    const draft = { id: aktif, blob: file, at: Date.now(), ...loc };
    await saveDraft(draft);
    setUrls((s) => ({ ...s, [aktif]: URL.createObjectURL(file) }));
    let lolos = true;
    if (LIVE && prefix === "titik") {
      if (!homeId()) return setPesan("Isi data rumah dulu sebelum mengambil foto.");
      try {
        const r = await kirim(draft, false);
        if (r && !r.valid) { lolos = false; setPesan(!r.location_ok ? "Foto belum lolos cek lokasi. Ambil foto di rumahmu." : "Foto belum lolos cek waktu. Ambil ulang foto."); }
      } catch (e) {
        if (e instanceof ApiError && e.status === 0) { setPending([...new Set([...pending(), aktif])]); setPesan("Foto tersimpan di perangkat dan dikirim saat ada sinyal."); }
        else { lolos = false; setPesan(e instanceof ApiError ? e.message : "Foto gagal dikirim."); }
      }
    }
    set({ foto: { ...j.foto, [aktif]: { lolos, terang: t } } });
  }

  async function hapus(id: string) {
    await deleteDraft(id);
    setUrls((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== id)));
    set({ foto: Object.fromEntries(Object.entries(j.foto).filter(([k]) => k !== id)) });
  }

  const selesai = slots.filter((_, i) => j.foto[`${prefix}-${i}`]?.lolos).length;
  return (
    <div className="flex flex-col gap-3">
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { pilih(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="grid grid-cols-3 gap-2">
        {slots.map((nama, i) => {
          const id = `${prefix}-${i}`;
          return (
            <button key={id} type="button" className="photo" aria-label={urls[id] ? `Ganti foto ${nama}` : `Ambil foto ${nama}`}
              onClick={() => { setAktif(id); setTimeout(() => input.current?.click(), 0); }}
              onContextMenu={(e) => { e.preventDefault(); if (urls[id]) hapus(id); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {urls[id] && <img src={urls[id]} alt={nama} />}
              <span className="cap">Foto {i + 1}</span>
            </button>
          );
        })}
      </div>
      <p className="t-sec m-0" aria-live="polite">{pesan || `${selesai} dari ${slots.length} foto. Ketuk kotak untuk mengambil atau mengganti.`}</p>
    </div>
  );
}
