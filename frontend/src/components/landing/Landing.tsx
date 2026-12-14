"use client";
import "@fontsource/newsreader/300.css";
import "@fontsource-variable/geist/index.css";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef } from "react";
import Cards from "./Cards";
import Grass from "./Grass";
import "./landing.css";

// Tur interaktif memuat komponen asli app, jadi hanya dimuat di browser.
const HeroTour = dynamic(() => import("../hero-tour/HeroTour"), { ssr: false, loading: () => <div style={{ width: "100%", aspectRatio: "1000 / 470", borderRadius: 18, background: "rgba(255,255,255,.12)" }} /> });

const LOGOS: [string, React.ReactNode][] = [
  ["Pemilik rumah", <path key="a" d="M3 11l9-8 9 8v9H3z" />],
  ["Pendamping", <circle key="b" cx="12" cy="12" r="8" />],
  ["Lembaga zakat", <path key="c" d="M12 3l9 16H3z" />],
  ["Program CSR", <rect key="d" x="4" y="4" width="16" height="16" rx="3" />],
  ["Pemda", <path key="e" d="M12 3l3 6 6 1-4.5 4 1.5 6-6-3-6 3 1.5-6L3 10l6-1z" />],
  ["Ahli sipil", <path key="f" d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" />],
];

export default function Landing() {
  const cursor = useRef({ x: 0, y: 0 });
  const hero = useRef<HTMLElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const grass = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cursor.current = { x: innerWidth / 2, y: innerHeight / 2 };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rx = 0, ry = 0, tx = 0, ty = 0, raf = 0;
    const mv = (e: PointerEvent) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
    };
    const tick = () => {
      rx += (tx - rx) * 0.08; ry += (ty - ry) * 0.08;
      if (tilt.current) tilt.current.style.transform = `perspective(calc(var(--u) * 160)) translateY(calc(var(--u) * ${(ry * -0.5).toFixed(3)})) rotateY(${(rx * 4.5).toFixed(2)}deg) rotateX(${(-ry * 4).toFixed(2)}deg)`;
      if (grass.current) grass.current.style.transform = `translate(calc(var(--u) * ${(-rx * 1.2).toFixed(3)}), calc(var(--u) * ${(-ry * 0.5).toFixed(3)}))`;
      raf = requestAnimationFrame(tick);
    };
    if (!reduce) { addEventListener("pointermove", mv); raf = requestAnimationFrame(tick); }
    return () => { removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="lp">
      <section className="lp-hero" ref={hero}>
        <nav className="lp-nav" aria-label="Utama">
          <Link href="/" className="lp-logo">
            <i><svg viewBox="0 0 24 24" fill="#1b48e8" aria-hidden="true"><path d="M12 3l7 8h-4.5v6h-5v-6H5z" /></svg></i>Tapak
          </Link>
          <div className="lp-links"><a href="#manfaat">Produk</a><a href="#manfaat">Manfaat</a><a href="#manfaat">Solusi</a><a href="#manfaat">Harga</a><a href="#manfaat">Sumber</a></div>
          <div className="lp-nav-r"><Link href="/lembaga/masuk" className="lp-login">Masuk</Link><Link href="/masuk" className="lp-get">Mulai</Link></div>
        </nav>
        <div className="lp-copy">
          <span className="lp-badge" style={{ animationDelay: "0s" }}><i><svg viewBox="0 0 24 24" fill="none" stroke="#1b48e8" strokeWidth="2.2" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></svg></i>PERBAIKAN RUMAH BERTAHAP</span>
          <h1 style={{ animationDelay: ".07s" }}>Perbaikan rumah yang<br />mengikuti kemampuan</h1>
          <p style={{ animationDelay: ".14s" }}>Setiap rumah punya kondisi, biaya, dan pihak yang terlibat berbeda-beda.</p>
          <div className="lp-btns" style={{ animationDelay: ".21s" }}>
            <a href="#manfaat" className="lp-dark" onClick={(e) => e.preventDefault()}>Lihat Manfaat</a>
            <a href="#" className="lp-tour" onClick={(e) => e.preventDefault()}>▷ Lihat cara kerjanya</a>
          </div>
        </div>
        <div className="lp-dash-in"><HeroTour /></div>
        <div className="lp-grass-pos" ref={grass}><Grass cursor={cursor} /></div>
        <div className="lp-marquee" aria-label="Untuk siapa Tapak">
          <div>
            {[0, 1].map((k) => (
              <ul key={k} aria-hidden={k === 1}>
                {LOGOS.map(([n, g]) => (
                  <li key={n}><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">{g}</svg>{n}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>
      <Cards />
    </div>
  );
}
