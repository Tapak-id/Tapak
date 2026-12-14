"use client";
import { useEffect, useRef, useState } from "react";
import { ASSET } from "./assets";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* 1. Mainan fisika: dua cakram (rumah & rupiah) dihubungkan batang tetap */
function Toy() {
  const box = useRef<HTMLDivElement>(null);
  const A = useRef<HTMLDivElement>(null);
  const B = useRef<HTMLDivElement>(null);
  const rod = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const u = () => parseFloat(getComputedStyle(el).getPropertyValue("--u")) || 10;
    const R = 3.3, L = 12.3;
    const p = [{ x: 0, y: 0, vx: 0, vy: 0 }, { x: 0, y: 0, vx: 0, vy: 0 }];
    let init = false, mouse: { x: number; y: number } | null = null, held = -1, raf = 0;
    const els = [A.current!, B.current!];
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse = { x: (e.clientX - r.left) / u(), y: (e.clientY - r.top) / u() }; };
    const leave = () => { mouse = null; };
    const downf = (e: PointerEvent) => {
      move(e); if (!mouse) return;
      held = p.findIndex((q) => Math.hypot(q.x - mouse!.x, q.y - mouse!.y) < R + 1);
      if (held >= 0) el.setPointerCapture(e.pointerId);
    };
    const upf = () => { held = -1; };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", downf); el.addEventListener("pointerup", upf); el.addEventListener("pointercancel", upf);
    const tick = () => {
      const r = el.getBoundingClientRect(), W = r.width / u(), H = r.height / u();
      if (!init) { p[0].x = W / 2 - L / 2; p[1].x = W / 2 + L / 2; p[0].y = p[1].y = H * 0.45; init = true; }
      for (let i = 0; i < 2; i++) {
        const q = p[i];
        q.vy += 0.045;
        if (mouse && !reduce) {
          const dx = mouse.x - q.x, dy = mouse.y - q.y, d = Math.hypot(dx, dy);
          if (held === i) { q.vx += (mouse.x - q.x) * 0.2; q.vy += (mouse.y - q.y) * 0.2; q.vx *= 0.6; q.vy *= 0.6; }
          else if (d < 20 && d > 0.1) { q.vx += (dx / d) * 0.012 * (20 - d) * 0.15; q.vy += (dy / d) * 0.012 * (20 - d) * 0.15; }
        }
        q.vx *= 0.985; q.vy *= 0.985;
        q.x += q.vx; q.y += q.vy;
        if (q.x < R) { q.x = R; q.vx *= -0.55; } if (q.x > W - R) { q.x = W - R; q.vx *= -0.55; }
        if (q.y < R) { q.y = R; q.vy *= -0.55; } if (q.y > H - R) { q.y = H - R; q.vy *= -0.4; q.vx *= 0.97; }
      }
      for (let k = 0; k < 4; k++) { // batang tetap
        const dx = p[1].x - p[0].x, dy = p[1].y - p[0].y, d = Math.hypot(dx, dy) || 1, diff = (d - L) / d / 2;
        p[0].x += dx * diff; p[0].y += dy * diff; p[1].x -= dx * diff; p[1].y -= dy * diff;
      }
      els.forEach((e, i) => (e.style.transform = `translate(${(p[i].x - R) * u()}px,${(p[i].y - R) * u()}px)`));
      const dx = p[1].x - p[0].x, dy = p[1].y - p[0].y;
      rod.current!.style.transform = `translate(${p[0].x * u()}px,${p[0].y * u()}px) rotate(${Math.atan2(dy, dx)}rad)`;
      rod.current!.style.width = `${Math.hypot(dx, dy) * u()}px`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerdown", downf); el.removeEventListener("pointerup", upf); el.removeEventListener("pointercancel", upf); };
  }, []);
  return (
    <div className="lp-scene lp-toy" ref={box}>
      <div className="lp-rod" ref={rod} />
      <div className="lp-disc" ref={A}>🏠</div>
      <div className="lp-disc lp-disc-b" ref={B}>Rp</div>
    </div>
  );
}

/* 2. Tiga langkah, denyut sepanjang penghubung, panah mengikuti kursor */
function Steps() {
  const labels = ["foto lengkap", "siap diajukan", "disetujui"];
  const titles = ["Pemilik", "Pendamping", "Lembaga"];
  const [pt, setPt] = useState<{ x: number; y: number; i: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const on = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    setPt({ x, y: e.clientY - r.top, i: clamp(Math.floor((x / r.width) * 3), 0, 2) });
  };
  return (
    <div className="lp-scene lp-steps" ref={ref} onPointerMove={on} onPointerLeave={() => setPt(null)}>
      {titles.map((t, i) => (
        <div key={t} className={`lp-step ${pt?.i === i ? "hot" : ""}`}><small>{i + 1}</small><b>{t}</b></div>
      ))}
      <span className="lp-pulse p1" /><span className="lp-pulse p2" />
      {pt && (
        <div className="lp-cursor" style={{ transform: `translate(${pt.x}px,${pt.y}px)` }}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 2l12 5-5 2-2 5z" fill="#fff" /></svg>
          <span>{labels[pt.i]}</span>
        </div>
      )}
    </div>
  );
}

/* 3. Kurva tren dengan titik yang mengikuti kursor */
function Trend() {
  const pts = [0.62, 0.55, 0.5, 0.42, 0.46, 0.3, 0.34, 0.22, 0.26, 0.14];
  const [t, setT] = useState(0.55);
  const ref = useRef<HTMLDivElement>(null);
  const W = 100, H = 50;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * W, v * H] as const);
  const path = xy.map(([x, y], i) => (i ? `L${x} ${y}` : `M${x} ${y}`)).join(" ");
  const at = (f: number) => { const k = f * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)); return pts[i] + (pts[i + 1] - pts[i]) * (k - i); };
  const y = at(t) * H;
  const rumah = Math.round(38 + (1 - at(t) / 0.62) * 222 * 0.9);
  const pct = Math.round(4 + (1 - at(t) / 0.62) * 23);
  return (
    <div className="lp-scene lp-trend" ref={ref}
      onPointerMove={(e) => { const r = ref.current!.getBoundingClientRect(); setT(clamp((e.clientX - r.left) / r.width, 0, 1)); }}
      onPointerLeave={() => setT(0.55)}>
      <div className="lp-fig"><b>{rumah}</b><span>rumah terbantu <i>+{pct}%</i></span><small>contoh ilustrasi</small></div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={`${path} L${W} ${H} L0 ${H}Z`} className="fill" /><path d={path} className="line" />
      </svg>
      <span className="lp-dot" style={{ left: `${t * 100}%`, top: `calc(100% - var(--u) * ${22 * (1 - y / H)})` }} />
    </div>
  );
}

const CARDS = [
  { t: "Pemilik rumah", d: "Simpan berkas, foto, dan rencana perbaikan rumah di satu tempat, tanpa kata sandi.", s: <Toy /> },
  { t: "Pendamping & lembaga", d: "Berkas rapi, tahapan jelas, dan persetujuan yang tercatat dari pengajuan sampai selesai.", s: <Steps /> },
  { t: "Laporan dampak", d: "Lihat berapa rumah terbantu dan perkembangannya, lengkap dengan bukti foto sebelum dan sesudah.", s: <Trend /> },
];

export default function Cards({ cursor }: { cursor: React.MutableRefObject<{ x: number; y: number }> }) {
  const sec = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = sec.current!;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.15 });
    io.observe(el);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mv = () => {
      if (reduce) return;
      const f = cursor.current.x / innerWidth - 0.5;
      el.style.setProperty("--shift", `${(-f * 1.6).toFixed(2)}`);
    };
    addEventListener("pointermove", mv);
    return () => { io.disconnect(); removeEventListener("pointermove", mv); };
  }, [cursor]);
  return (
    <section className="lp-uses" ref={sec} id="manfaat" aria-labelledby="uses-h">
      <h2 id="uses-h">Satu alur untuk semua yang terlibat</h2>
      <p>Dari pemilik rumah sampai lembaga pendana, semua bekerja di berkas yang sama.</p>
      <div className="lp-cards">
        {CARDS.map((c, i) => (
          <article key={c.t} className={`lp-card ${seen ? "in" : ""}`} style={{ transitionDelay: `${i * 90}ms` }}>
            {c.s}
            <div className="lp-card-grass" style={{ backgroundImage: `url(${ASSET.cardGrass})` }} />
            <div className="lp-card-body"><h3>{c.t}</h3><span>{c.d}</span></div>
          </article>
        ))}
      </div>
    </section>
  );
}
