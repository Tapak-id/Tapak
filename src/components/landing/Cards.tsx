"use client";
import { useEffect, useRef, useState } from "react";
import { ASSET } from "./assets";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const unit = (el: Element) => parseFloat(getComputedStyle(el).getPropertyValue("--u")) || 10;

/* 1. Mainan fisika: dua cakram dengan batang tetap 12,3 rem */
function Toy() {
  const box = useRef<HTMLDivElement>(null);
  const els = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const rod = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const R = [4.8, 3.7], L = 12.3;
    const p = [{ x: 0, y: 0, vx: 0, vy: 0 }, { x: 0, y: 0, vx: 0, vy: 0 }];
    let mouse: { x: number; y: number } | null = null, held = -1, raf = 0;
    const home = () => { const r = el.getBoundingClientRect(), u = unit(el), W = r.width / u, H = r.height / u; const a = { x: W * 0.4, y: H * 0.34 }; return [a, { x: a.x + L * Math.cos(0.62), y: a.y + L * Math.sin(0.62) }]; };
    let hm = home(); p.forEach((q, i) => { q.x = hm[i].x; q.y = hm[i].y; });
    const pt = (e: PointerEvent) => { const r = el.getBoundingClientRect(), u = unit(el); return { x: (e.clientX - r.left) / u, y: (e.clientY - r.top) / u }; };
    const mv = (e: PointerEvent) => { mouse = pt(e); };
    const lv = () => { mouse = null; };
    const dn = (e: PointerEvent) => { mouse = pt(e); held = p.findIndex((q, i) => Math.hypot(q.x - mouse!.x, q.y - mouse!.y) < R[i] + 0.8); if (held >= 0) el.setPointerCapture(e.pointerId); };
    const upf = () => { held = -1; };
    el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv); el.addEventListener("pointerdown", dn);
    el.addEventListener("pointerup", upf); el.addEventListener("pointercancel", upf);
    const tick = () => {
      const u = unit(el); hm = home();
      for (let i = 0; i < 2; i++) {
        const q = p[i];
        q.vx += (hm[i].x - q.x) * 0.012; q.vy += (hm[i].y - q.y) * 0.012; // pegas ke posisi asal
        if (mouse && !reduce) {
          const dx = mouse.x - q.x, dy = mouse.y - q.y, d = Math.hypot(dx, dy);
          if (held === i) { q.vx = (q.vx + dx * 0.25) * 0.55; q.vy = (q.vy + dy * 0.25) * 0.55; }
          else if (held < 0 && d < 20 && d > 0.1) { const f = (1 - d / 20) * 0.05; q.vx += (dx / d) * f; q.vy += (dy / d) * f; }
        }
        q.vx *= 0.92; q.vy *= 0.92; q.x += q.vx; q.y += q.vy;
      }
      for (let k = 0; k < 5; k++) {
        const dx = p[1].x - p[0].x, dy = p[1].y - p[0].y, d = Math.hypot(dx, dy) || 1, f = (d - L) / d / 2;
        p[0].x += dx * f; p[0].y += dy * f; p[1].x -= dx * f; p[1].y -= dy * f;
      }
      els.forEach((e, i) => { e.current!.style.transform = `translate(${(p[i].x - R[i]) * u}px,${(p[i].y - R[i]) * u}px)`; });
      const dx = p[1].x - p[0].x, dy = p[1].y - p[0].y;
      rod.current!.style.transform = `translate(${p[0].x * u}px,${p[0].y * u}px) rotate(${Math.atan2(dy, dx)}rad)`;
      rod.current!.style.width = `${Math.hypot(dx, dy) * u}px`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", lv); el.removeEventListener("pointerdown", dn); el.removeEventListener("pointerup", upf); el.removeEventListener("pointercancel", upf); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="lp-scene lp-toy" ref={box}>
      <div className="lp-rod" ref={rod} />
      <div className="lp-disc big" ref={els[0]}>
        <svg viewBox="0 0 24 24" fill="#0b0b0f" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1h3a2 2 0 0 1 2 2v4H3zm7-3v1h4V5zM3 14h7v1.5h4V14h7v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
      </div>
      <div className="lp-disc" ref={els[1]}><b>Rp</b></div>
    </div>
  );
}

/* 2. Tiga langkah, denyut sepanjang garis, panah berlabel mengikuti kursor */
const STEPS = [
  { k: "Pemicu", t: "Berkas rumah baru dibuat", tags: [] as string[] },
  { k: "Ekstrak Data", t: "Baca foto & data rumah", tags: [] as string[] },
  { k: "Validasi", t: "Cek foto & lokasi", tags: ["nama", "alamat", "jenis", "tanggal"] },
];
const SAY = ["bagus", "lanjut", "disetujui"];
function Steps() {
  const box = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState(-1);
  const [idle, setIdle] = useState(0);
  const target = useRef<{ x: number; y: number } | null>(null);
  const cur = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const id = setInterval(() => setIdle((i) => (i + 1) % 2), 1400);
    const el = box.current!;
    let raf = 0;
    const tick = () => {
      const u = unit(el);
      const rest = { x: 44 * u, y: 25 * u };
      const t = target.current ?? rest;
      cur.current.x += (t.x - cur.current.x) * 0.14; cur.current.y += (t.y - cur.current.y) * 0.14;
      arrow.current!.style.transform = `translate(${cur.current.x}px,${cur.current.y}px)`;
      raf = requestAnimationFrame(tick);
    };
    cur.current = { x: 44 * unit(el), y: 25 * unit(el) };
    raf = requestAnimationFrame(tick);
    return () => { clearInterval(id); cancelAnimationFrame(raf); };
  }, []);
  const pm = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); target.current = { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const lines = hot < 0 ? [idle] : Array.from({ length: hot }, (_, i) => i);
  return (
    <div className="lp-scene lp-steps" ref={box} onPointerMove={pm} onPointerLeave={() => { target.current = null; setHot(-1); }}>
      <div className="lp-row">
        {STEPS.map((s, i) => (
          <div key={s.k} className="lp-row-i">
            {i > 0 && <span className="lp-line">{lines.includes(i - 1) && <i key={`${hot}-${idle}`} />}</span>}
            <div className={`lp-step ${hot === i ? "hot" : ""}`} onPointerEnter={() => setHot(i)}>
              <div className="hd"><span>{s.k}</span><i>⋮</i></div>
              <p>{s.t}</p>
              {s.tags.length > 0 && <div className="tg">{s.tags.map((t) => <em key={t}>{t}</em>)}</div>}
            </div>
          </div>
        ))}
      </div>
      <div className="lp-arrow" ref={arrow}>
        <svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 2l13 6-6 2-2 6z" fill="#fff" stroke="#0b0b0f" strokeWidth="1" strokeLinejoin="round" /></svg>
        <span><i style={{ backgroundImage: `url(${ASSET.avatars})`, backgroundSize: "300% 200%", backgroundPosition: "50% 0" }} />{SAY[hot < 0 ? 1 : hot]}</span>
      </div>
    </div>
  );
}

/* 3. Kurva tren, titik mengikuti kursor */
function Trend() {
  const box = useRef<HTMLDivElement>(null);
  const [t, setT] = useState<number | null>(null);
  const pts = [0.78, 0.74, 0.7, 0.6, 0.64, 0.5, 0.46, 0.34, 0.28, 0.14];
  const W = 100, H = 50;
  const at = (f: number) => { const k = f * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)); return pts[i] + (pts[i + 1] - pts[i]) * (k - i); };
  const path = pts.map((v, i) => `${i ? "L" : "M"}${(i / (pts.length - 1)) * W} ${v * H}`).join(" ");
  const f = t ?? 0.5;
  const lo = at(0), hi = at(1), norm = (lo - at(f)) / (lo - hi);
  const count = t === null ? 124 : Math.round(38 + norm * 222);
  const pct = t === null ? 18 : Math.round(4 + norm * 23);
  const y = at(f) * H;
  return (
    <div className="lp-scene lp-trend" ref={box}
      onPointerMove={(e) => { const r = box.current!.getBoundingClientRect(); setT(clamp((e.clientX - r.left - r.width * 0.4) / (r.width * 0.6), 0, 1)); }}
      onPointerLeave={() => setT(null)}>
      <div className="lp-chart">
        <h4>Tren Rumah Terbantu</h4>
        <p><b>+{pct}%</b> Kenaikan</p>
        <div className="lp-plot">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path d={`${path} L${W} ${H} L0 ${H}Z`} className="fill" /><path d={path} className="line" /></svg>
          <span className="lp-drop" style={{ left: `${f * 100}%`, top: `${(y / H) * 100}%` }} />
          <span className="lp-dot" style={{ left: `${f * 100}%`, top: `${(y / H) * 100}%` }} />
          <span className="lp-tip" style={{ left: `${f * 100}%`, top: `${(y / H) * 100}%` }}>{count} rumah</span>
        </div>
        <small>contoh ilustrasi</small>
      </div>
    </div>
  );
}

const CARDS = [
  { cls: "c1", t: "Pemilik Rumah", d: "Simpan berkas, foto, dan rencana perbaikan rumah di satu tempat, tanpa kata sandi.", s: <Toy />, g: ASSET.cardHill },
  { cls: "c2", t: "Pendamping & Lembaga", d: "Periksa kelengkapan berkas, rapikan tahapan, dan setujui pengajuan dengan alur yang jelas.", s: <Steps />, g: ASSET.cardHill },
  { cls: "c3", t: "Laporan Dampak", d: "Pantau rumah yang terbantu dan bukti foto sebelum dan sesudah, otomatis tersusun.", s: <Trend />, g: ASSET.cardGrass },
];

export default function Cards() {
  const sec = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.1 });
    io.observe(sec.current!);
    return () => io.disconnect();
  }, []);
  const shift = (e: React.PointerEvent<HTMLElement>) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width - 0.5, fy = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty("--gx", String(-fx * 1.6));
    e.currentTarget.style.setProperty("--gy", String(-fy * 1.6));
  };
  return (
    <section className="lp-uses" ref={sec} id="manfaat" aria-labelledby="uses-h">
      <span className="lp-tag"><i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></svg></i>MANFAAT</span>
      <div className="lp-uh">
        <h2 id="uses-h">Satu alur untuk<br />semua pihak</h2>
        <p>Tapak membantu mengoordinasikan perbaikan rumah antara pemilik, pendamping, dan lembaga pendana, tetap jelas dan terkendali.</p>
      </div>
      <div className="lp-cards">
        {CARDS.map((c, i) => (
          <article key={c.t} className={`lp-card ${c.cls} ${seen ? "in" : ""}`} style={{ transitionDelay: `${i * 90}ms` }} onPointerMove={shift}
            onPointerLeave={(e) => { e.currentTarget.style.setProperty("--gx", "0"); e.currentTarget.style.setProperty("--gy", "0"); }}>
            <span className="lp-arc a1" /><span className="lp-arc a2" /><span className="lp-box" />
            <div className="lp-cg" style={{ backgroundImage: `url(${c.g})`}} />
            {c.s}
            <div className="lp-cb"><h3>{c.t}</h3><p>{c.d}</p></div>
          </article>
        ))}
      </div>
    </section>
  );
}
