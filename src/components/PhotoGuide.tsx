"use client";
import { Camera, CheckCircle2, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteDraft, loadDrafts, saveDraft } from "@/lib/drafts";

export const SLOTS = [
  { id: "depan", label: "Tampak depan rumah", hint: "Berdiri di jalan, seluruh rumah terlihat." },
  { id: "atap", label: "Atap dari luar", hint: "Arahkan kamera ke sisi atap yang paling rusak." },
  { id: "plafon", label: "Plafon dari dalam", hint: "Foto noda atau bocoran di langit-langit." },
  { id: "dinding", label: "Dinding dan lantai", hint: "Dekatkan ke bagian yang lembap atau retak." },
  { id: "toilet", label: "Toilet dan kamar mandi", hint: "Tampak seluruh ruangan." },
  { id: "saluran", label: "Saluran air sekitar rumah", hint: "Selokan atau drainase di depan rumah." },
];

type Draft = { id: string; blob: Blob; lat?: number; lng?: number; accuracyM?: number; at: number };

export function PhotoGuide() {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    loadDrafts().then((list) => setDrafts(Object.fromEntries(list.map((d) => [d.id, d])))).catch(() => {});
  }, []);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const d of Object.values(drafts)) next[d.id] = URL.createObjectURL(d.blob);
    setUrls(next);
    return () => Object.values(next).forEach(URL.revokeObjectURL);
  }, [drafts]);

  const locate = () =>
    new Promise<{ lat?: number; lng?: number; accuracyM?: number }>((resolve) => {
      if (!("geolocation" in navigator)) return resolve({});
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy }),
        () => resolve({}),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

  async function onPick(id: string, file: File | undefined) {
    if (!file) return;
    setError("");
    if (file.size > 8 * 1024 * 1024) return setError("Ukuran foto maksimal 8 MB.");
    const loc = await locate();
    const d: Draft = { id, blob: file, at: Date.now(), ...loc };
    await saveDraft(d);
    setDrafts((s) => ({ ...s, [id]: d }));
  }

  async function onRemove(id: string) {
    await deleteDraft(id);
    setDrafts((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== id)));
  }

  const done = Object.keys(drafts).length;
  return (
    <section aria-labelledby="foto">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="foto" className="text-lg font-bold">Enam foto terpandu</h2>
        <span className="text-sm font-semibold text-brand" aria-live="polite">{done}/6 foto</span>
      </div>
      {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {SLOTS.map((s) => {
          const d = drafts[s.id];
          return (
            <li key={s.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{s.label}</p>
                  <p className="text-sm text-muted">{s.hint}</p>
                </div>
                {d && <CheckCircle2 className="shrink-0 text-ok" size={22} aria-label="Sudah diambil" />}
              </div>
              {d && urls[s.id] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls[s.id]} alt={`Foto ${s.label}`} className="mt-3 h-36 w-full rounded-xl object-cover" />
              )}
              {d && (
                <p className="mt-2 flex items-center gap-1 text-xs text-muted">
                  <MapPin size={14} aria-hidden />
                  {d.lat !== undefined ? `Lokasi tercatat (±${Math.round(d.accuracyM ?? 0)} m)` : "Lokasi tidak tersedia, perlu audit manual"}
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <label className="tap inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark focus-within:outline focus-within:outline-3 focus-within:outline-clay">
                  <Camera size={16} aria-hidden />
                  {d ? "Ganti foto" : "Ambil foto"}
                  <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onPick(s.id, e.target.files?.[0])} />
                </label>
                {d && (
                  <button type="button" onClick={() => onRemove(s.id)} className="tap rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:bg-surface">
                    Hapus
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-muted">Foto tersimpan di perangkat ini sebagai draf. Anda bisa melanjutkan tanpa sinyal.</p>
    </section>
  );
}
