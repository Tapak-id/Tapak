"use client";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Ajukan from "@/app/(app)/ajukan/page";
import Ditinjau from "@/app/(app)/ditinjau/page";
import Keputusan from "@/app/(app)/keputusan/page";
import LembagaCocok from "@/app/(app)/lembaga-cocok/page";
import Rencana from "@/app/(app)/rencana/page";
import SaranAi from "@/app/(app)/saran-ai/page";
import Pendanaan from "@/app/lembaga/pendanaan/page";
import Pengajuan from "@/app/lembaga/pengajuan/page";
import { setDemoMode } from "@/lib/api";
import { JourneyProvider } from "@/lib/journey";
import { AbortTour, createEngine, LANDSCAPE, LAPTOP, PORTRAIT, type Dims, type Engine } from "./engine";
import { runTour, runTourLembaga, STEPS, STEPS_LEMBAGA } from "./tour";
import "./hero-tour.css";

type Role = "pemilik" | "lembaga";
type View = "saran" | "rencana" | "lembaga" | "ajukan" | "ditinjau" | "keputusan" | "pengajuan" | "pendanaan";
const VIEWS: Record<View, () => React.JSX.Element> = { pengajuan: Pengajuan, pendanaan: Pendanaan, saran: SaranAi, rencana: Rencana, lembaga: LembagaCocok, ajukan: Ajukan, ditinjau: Ditinjau, keputusan: Keputusan };
// Navigasi app diganti perubahan view di dalam frame. Alur "cek lokasi" dan "dana" dilewati di demo.
const ROUTES: Record<string, View> = {
  "/saran-ai": "saran", "/rencana": "rencana", "/cek-lokasi": "lembaga", "/dana": "lembaga", "/lembaga-cocok": "lembaga",
  "/ajukan": "ajukan", "/ditinjau": "ditinjau", "/keputusan": "keputusan",
  "/lembaga/pengajuan": "pengajuan", "/lembaga/pendanaan": "pendanaan",
};

const Arrow = () => (
  <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><path d="M3 2l15 11-6.4 1.3 3.7 7.6-3.3 1.6-3.7-7.6L3 21z" fill="#0b1f6b" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></svg>
);

export default function HeroTour() {
  const [role, setRole] = useState<Role>("pemilik");
  return <Tour key={role} role={role} onRole={setRole} />;
}

function Tour({ role, onRole }: { role: Role; onRole: (r: Role) => void }) {
  const lembaga = role === "lembaga";
  const steps = lembaga ? STEPS_LEMBAGA : STEPS;
  const last = steps.length - 1;
  const firstView: View = lembaga ? "pengajuan" : "saran";
  const lastView: View = lembaga ? "pendanaan" : "keputusan";
  useState(() => { setDemoMode(true); }); // sebelum layar pertama dirender
  const reduced = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)[0];
  const [view, setView] = useState<View>(reduced ? lastView : firstView);
  const [round, setRound] = useState(0);
  const [mode, setMode] = useState<"playing" | "manual">(reduced ? "manual" : "playing");
  const [step, setStep] = useState(reduced ? last : 0);
  const [toast, setToast] = useState("");
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  // Layar sempit: frame berbentuk HP (potret) berukuran asli, bukan layout lebar yang diciutkan.
  const [portrait, setPortrait] = useState(() => matchMedia("(max-width: 960px)").matches);
  const dims = useRef<Dims>(lembaga ? LAPTOP : portrait ? PORTRAIT : LANDSCAPE);
  dims.current = lembaga ? LAPTOP : portrait ? PORTRAIT : LANDSCAPE;

  const frame = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const cursorEl = useRef<HTMLDivElement>(null);
  const rippleEl = useRef<HTMLDivElement>(null);
  const byTour = useRef(false); // true hanya selama klik buatan tur
  const engine = useRef<Engine | null>(null);
  const ac = useRef<AbortController | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { setDemoMode(true); return () => setDemoMode(false); }, []);

  const go = useCallback((href: string) => {
    const v = ROUTES[href.split(/[?#]/)[0].replace(/(.)\/$/, "$1")];
    if (v) { setView(v); if (scroller.current) scroller.current.scrollTop = 0; return; }
    setToast("Bagian ini ada di aplikasi lengkap.");
    clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 2200);
  }, []);
  const router = useMemo(() => ({ push: go, replace: go, back() {}, forward() {}, refresh() {}, prefetch() {} }) as unknown as AppRouterInstance, [go]);

  // window.open diganti perubahan view selama hero aktif; dipulihkan saat unmount.
  useEffect(() => {
    const orig = window.open;
    window.open = ((url?: string | URL) => { if (url) go(String(url)); return null; }) as typeof window.open;
    return () => { window.open = orig; clearTimeout(toastTimer.current); };
  }, [go]);

  useEffect(() => {
    const mq = matchMedia("(max-width: 960px)");
    const on = () => { setPortrait(mq.matches); engine.current?.camera.set(); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Skala frame: koordinat demo dikalikan lebar frame / lebar demo.
  useEffect(() => {
    const f = frame.current!, i = inner.current!;
    const fit = () => { i.style.transform = `scale(${f.clientWidth / dims.current.w})`; };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(f);
    const io = new IntersectionObserver(([en]) => setInView(en.isIntersecting), { rootMargin: "-15% 0px -15% 0px" });
    io.observe(f);
    engine.current = createEngine({ inner: i, stage: stage.current!, scroller: scroller.current!, cursor: cursorEl.current!, ripple: rippleEl.current!, byTour, dims });
    setReady(true);
    return () => { ro.disconnect(); io.disconnect(); ac.current?.abort(); };
  }, []);

  useEffect(() => { if (inner.current && frame.current) inner.current.style.transform = `scale(${frame.current.clientWidth / dims.current.w})`; }, [portrait]);

  const resetAll = useCallback(async (signal: AbortSignal) => {
    const e = engine.current!;
    e.camera.set(); e.cursor.set(900, 440); e.cursor.show(false);
    setView(firstView); setStep(0); setToast(""); setRound((r) => r + 1);
    if (scroller.current) scroller.current.scrollTop = 0;
    await e.sleep(250, signal); // beri waktu React memasang ulang layar dengan state bersih
  }, [firstView]);

  // Putaran tur: jalan hanya saat terlihat dan mode "playing". Keluar viewport = berhenti; masuk lagi = mulai dari awal.
  useEffect(() => {
    if (!ready || !inView || mode !== "playing" || reduced) return;
    const c = new AbortController(); ac.current = c;
    (async () => {
      try {
        for (;;) { await resetAll(c.signal); await (lembaga ? runTourLembaga : runTour)(engine.current!, c.signal, setStep); }
      } catch (err) {
        if (err instanceof AbortTour) return;
        console.error(err); setMode("manual"); // tur gagal: serahkan ke pengunjung
        engine.current?.cursor.show(false); engine.current?.camera.set();
      }
    })();
    return () => c.abort();
  }, [ready, inView, mode, reduced, resetAll, lembaga]);

  // Link Next 15 menavigasi lewat instance global, bukan context. Cegat klik tautan di dalam layar HP (capture, sebelum React)
  // dan ganti jadi perubahan view. Berlaku untuk klik tur maupun pengunjung.
  useEffect(() => {
    const el = scroller.current!;
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest?.("a[href]");
      if (!a || !el.contains(a)) return;
      ev.preventDefault(); ev.stopPropagation();
      go(a.getAttribute("href") ?? "");
    };
    el.addEventListener("click", onClick, true);
    return () => el.removeEventListener("click", onClick, true);
  }, [go]);

  // Pengambilalihan: hanya input asli pengunjung (isTrusted). Klik buatan tur tidak memicu.
  useEffect(() => {
    const f = frame.current!;
    const take = (ev: Event) => {
      if ((ev.target as Element | null)?.closest?.(".ht-ctl")) return;
      if (!ev.isTrusted || !ac.current || ac.current.signal.aborted || mode !== "playing") return;
      ac.current.abort();
      engine.current?.cursor.show(false);
      engine.current?.camera.zoomTo(null, 1, 500, new AbortController().signal).catch(() => {});
      setMode("manual");
    };
    const evs = ["pointerdown", "wheel", "touchstart", "keydown"] as const;
    evs.forEach((n) => f.addEventListener(n, take, { passive: true }));
    return () => evs.forEach((n) => f.removeEventListener(n, take));
  }, [mode]);

  const View = VIEWS[view];
  const ctl = !reduced && (
    <div className="ht-ctl">
      {mode === "manual"
        ? <button type="button" onClick={() => setMode("playing")}>Putar ulang tur</button>
        : <button type="button" onClick={() => { ac.current?.abort(); engine.current?.cursor.show(false); engine.current?.camera.zoomTo(null, 1, 300, new AbortController().signal).catch(() => {}); setMode("manual"); setView(lastView); setStep(last); }}>Lompat ke akhir</button>}
    </div>
  );
  const caption = (
    <>
      <h2>{steps[step][0]}</h2>
      <p>{steps[step][1]}</p>
      <div className="ht-dots" aria-hidden="true">{steps.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <div className="ht-row">{ctl}
      <div className="ht-role" role="group" aria-label="Pilih tampilan">
        <button type="button" aria-pressed={!lembaga} onClick={() => onRole("pemilik")}>Pemilik rumah</button>
        <button type="button" aria-pressed={lembaga} onClick={() => onRole("lembaga")}>Lembaga</button>
      </div>
      </div>
    </>
  );
  return (
    <div className="ht-root">
    <div className={`ht-cap${lembaga ? " lap" : ""}`} aria-live="polite">{caption}</div>
    <div ref={frame} className={`ht-frame${lembaga ? " ht-laptop" : portrait ? " ht-portrait" : ""}`} role="region" aria-label="Demo interaktif Tapak: tur singkat dari saran AI sampai keputusan pendanaan. Anda bisa menggunakan aplikasinya langsung.">
      <div ref={inner} className="ht-inner" style={{ width: dims.current.w, height: dims.current.h }}>
        <div className="ht-stage" style={{ width: dims.current.w, height: dims.current.h }}>
          {lembaga ? (<>
          <div className="ht-lid">
            <div className="ht-lbezel">
              <i className="ht-cam" aria-hidden="true" />
              <div className="ht-lscreen">
                <div className="ht-clip"><div ref={stage} className="ht-zoom">
                  <div ref={scroller} className="ht-scroll">
                    <AppRouterContext.Provider value={router}>
                      <JourneyProvider key={round} persist={false}><View /></JourneyProvider>
                    </AppRouterContext.Provider>
                  </div>
                </div></div>
                <div className="ht-glare" aria-hidden="true" />
                {toast && <div className="ht-toast" role="status">{toast}</div>}
              </div>
            </div>
          </div>
          <div className="ht-base" aria-hidden="true"><i /></div>
          </>) : (
          <div className="ht-phone">
            <i className="ht-btn ht-b1" /><i className="ht-btn ht-b2" /><i className="ht-btn ht-b3" /><i className="ht-btn ht-b4" />
            <div className="ht-bezel">
              <div className="ht-screen">
                <div className="ht-status" aria-hidden="true"><b>9:41</b><span>5G ▂▄▆ ▭</span></div>
                <div className="ht-island" aria-hidden="true" />
                {/* Kamera hanya memperbesar isi layar; bodi HP tetap utuh */}
                <div className="ht-clip"><div ref={stage} className="ht-zoom">
                  <div ref={scroller} className="ht-scroll">
                    <AppRouterContext.Provider value={router}>
                      <JourneyProvider key={round} persist={false}><View /></JourneyProvider>
                    </AppRouterContext.Provider>
                  </div>
                </div></div>
                <div className="ht-glare" aria-hidden="true" />
                <div className="ht-home" aria-hidden="true" />
                {toast && <div className="ht-toast" role="status">{toast}</div>}
              </div>
            </div>
          </div>
          )}
        </div>
        <div ref={rippleEl} className="ht-ripple" aria-hidden="true" />
        <div ref={cursorEl} className="ht-cursor" aria-hidden="true"><Arrow /></div>
      </div>
    </div>
    </div>
  );
}
