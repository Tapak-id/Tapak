/* eslint-disable @next/next/no-img-element */
"use client";
import { Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Screen, Tag } from "@/components/mobile";
import { api, ApiError, fotoUrl, homeId, LIVE, TANDA_AREA, toPayload, type HomeDetail, type Kotak } from "@/lib/api";
import { useJourney } from "@/lib/journey";

type Item = { id: string; bagian: string; caption: string; label: string; tipe: "yakin" | "tanya" | "tukang" | "saran"; foto: string; kotak: Kotak | null };

const dilabel = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const NAMA: Record<string, string> = { atap: "atap", dinding: "dinding", lantai: "lantai", kamar_mandi: "kamar mandi" };

const CONTOH: Item[] = [
  { id: "c1", bagian: "atap", caption: "Kemungkinan atap bocor", label: "Noda di plafon", tipe: "tanya", foto: "/demo/foto-2.jpg", kotak: { x: 0.22, y: 0.3, w: 0.55, h: 0.3 } },
  { id: "c2", bagian: "rangka", caption: "Dekat plafon", label: "Kabel terbuka", tipe: "tukang", foto: "/demo/foto-2.jpg", kotak: { x: 0.08, y: 0.7, w: 0.6, h: 0.2 } },
  { id: "c3", bagian: "dinding", caption: "Plafon dan dinding", label: "Retak", tipe: "yakin", foto: "/demo/foto-6.jpg", kotak: { x: 0.1, y: 0.42, w: 0.6, h: 0.3 } },
  { id: "c4", bagian: "dinding", caption: "Cat mengelupas", label: "Dinding bawah lembap", tipe: "saran", foto: "/demo/foto-4.jpg", kotak: { x: 0.06, y: 0.58, w: 0.55, h: 0.3 } },
];

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const [live, setLive] = useState<Item[] | null>(null);
  const [state, setState] = useState<"jalan" | "siap" | "gagal">(LIVE ? "jalan" : "siap");
  const [pesan, setPesan] = useState("");
  const [aktif, setAktif] = useState(0);

  useEffect(() => {
    if (!LIVE) return;
    const id = homeId();
    if (!id) { setState("gagal"); setPesan("Isi data rumah dan foto dulu."); return; }
    let mati = false;
    (async () => {
      try {
        let d = await api.analyze(id) as HomeDetail | { analysis_status: string };
        for (let i = 0; i < 30 && !("assessment" in d); i++) {
          await new Promise((r) => setTimeout(r, 1500));
          const h = await api.home(id);
          if (h.analysis_status === "gagal") throw new ApiError(422, h.analysis_error ?? "Analisis gagal.");
          if (h.analysis_status === "selesai") d = h;
        }
        if (mati) return;
        const t = (d as HomeDetail).assessment?.temuan;
        const dari = (arr: NonNullable<typeof t>["yakin"], tipe: Item["tipe"]) => arr.map((x): Item => ({
          id: `${x.bagian}|${x.label}`, bagian: x.bagian, tipe, label: dilabel(x.label), kotak: x.kotak ?? null,
          caption: tipe === "tanya" ? `Kemungkinan ${NAMA[x.bagian] ?? x.bagian}` : `AI melihat · ${dilabel(NAMA[x.bagian] ?? x.bagian)}`,
          foto: x.foto_id ? fotoUrl(x.foto_id) : "",
        }));
        setLive([...dari(t?.tanya ?? [], "tanya"), ...dari(t?.yakin ?? [], "yakin")]);
        setState("siap");
      } catch (e) { if (!mati) { setState("gagal"); setPesan(e instanceof ApiError ? e.message : "Analisis gagal."); } }
    })();
    return () => { mati = true; };
  }, []);

  const daftar = useMemo(() => (LIVE ? (live ?? []) : CONTOH), [live]);
  const fotos = useMemo(() => [...new Set(daftar.map((t) => t.foto).filter(Boolean))], [daftar]);
  const fotoAktif = fotos[Math.min(aktif, Math.max(0, fotos.length - 1))];
  const dikonfirmasi = daftar.filter((t) => j.jawabanAi[t.id]).length;
  const jawab = (id: string, v: "ya" | "ubah") => set({ jawabanAi: { ...j.jawabanAi, [id]: v } });
  const pilih = (t: Item) => { const i = fotos.indexOf(t.foto); if (i >= 0) setAktif(i); };

  const simpan = async () => {
    if (!LIVE) return router.push("/rencana");
    const id = homeId();
    if (!id) return;
    try {
      const tanda = [...new Set(daftar.filter((t) => j.jawabanAi[t.id] === "ya" || j.jawabanAi[t.id] === "ubah").map((t) => TANDA_AREA[t.bagian]).filter(Boolean))];
      await api.putProfile(id, toPayload(j.profil, tanda));
      await api.analyze(id);
      router.push("/rencana");
    } catch (e) { setPesan(e instanceof ApiError ? e.message : "Gagal menyimpan."); }
  };

  return (
    <Screen title="Saran AI" back="/foto" actions={<button className="btn" data-tour="simpan" disabled={state !== "siap"} onClick={simpan}>Konfirmasi dan simpan</button>}>
      {state === "jalan" && <p className="t-sec m-0" aria-live="polite">AI sedang membaca fotomu...</p>}
      {pesan && <p role="alert" className="t-sec m-0">{pesan}</p>}
      {fotoAktif && (
        <div className="relative mx-auto w-fit overflow-hidden rounded-3xl bg-white shadow-[var(--shadow)]">
          <img src={fotoAktif} alt={`Foto ${fotos.indexOf(fotoAktif) + 1} dengan penanda saran AI`} className="block max-h-[42vh] w-auto" />
          <span className="tag solid absolute left-3 top-3 bg-white text-ink">Foto {fotos.indexOf(fotoAktif) + 1}</span>
          {daftar.map((t, n) => t.foto === fotoAktif && t.kotak && (
            <div key={t.id} aria-hidden className="absolute rounded-xl border-2 border-dashed border-white"
              style={{ left: `${t.kotak.x * 100}%`, top: `${t.kotak.y * 100}%`, width: `${t.kotak.w * 100}%`, height: `${t.kotak.h * 100}%` }}>
              <span className="absolute -left-2 -top-3 grid size-6 place-items-center rounded-full bg-navy text-xs font-bold text-white">{n + 1}</span>
            </div>
          ))}
        </div>
      )}
      {fotos.length > 1 && (
        <div className="flex justify-center gap-1.5" role="tablist" aria-label="Pilih foto">
          {fotos.map((f, i) => <button key={f} role="tab" aria-selected={f === fotoAktif} className={`btn-s ${f === fotoAktif ? "fill" : ""}`} onClick={() => setAktif(i)}>Foto {i + 1}</button>)}
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="t-head">AI melihat di fotomu</span>
        <Tag>{dikonfirmasi} dari {daftar.length} dikonfirmasi</Tag>
      </div>
      <ul className="card m-0 list-none p-0" data-tour="temuan">
        {daftar.map((t, n) => {
          const a = j.jawabanAi[t.id];
          return (
            <li key={t.id} className="row cursor-pointer" onClick={() => pilih(t)}>
              <div className="flex items-center gap-3">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${a ? "bg-blue-soft text-blue" : "bg-navy text-white"}`}>{n + 1}</span>
                <div className="flex flex-col">
                  <span className="t-sec">{t.caption}{t.tipe === "tanya" && !a ? " · mohon dicek" : ""}</span>
                  <span className="t-head">{t.label}</span>
                </div>
              </div>
              {a ? <span className="tag solid"><Check size={13} aria-hidden />{a === "ya" ? "Dikonfirmasi" : "Diubah"}</span>
                : t.tipe === "tukang" ? <span className="tag">Perlu dicek</span>
                : t.tipe === "saran" ? <span className="tag">Saran</span>
                : (
                  <div className="flex items-center gap-1.5">
                    <button className="btn-s fill" data-tour="ya" onClick={(e) => { e.stopPropagation(); jawab(t.id, "ya"); }}>Ya</button>
                    <button className="btn-s" onClick={(e) => { e.stopPropagation(); jawab(t.id, "ubah"); }}>Ubah</button>
                  </div>
                )}
            </li>
          );
        })}
      </ul>
      <p className="t-sec m-0">Garis putus-putus adalah perkiraan lokasi dari AI. Kamu yang memutuskan. Bagian yang kurang jelas atau menyangkut kelistrikan dicek tukang di lokasi.</p>
    </Screen>
  );
}
