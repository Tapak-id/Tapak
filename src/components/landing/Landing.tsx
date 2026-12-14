"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Brand } from "../Mascot";
import Cards from "./Cards";
import Dashboard from "./Dashboard";
import Grass from "./Grass";
import "./landing.css";

const AUDIENCE = ["Pemilik rumah", "Pendamping RT/PKK", "Lembaga zakat", "Program CSR", "Pemerintah daerah", "Ahli sipil", "Tukang lokal"];

export default function Landing() {
  const cursor = useRef({ x: 0, y: 0 });
  const hero = useRef<HTMLElement>(null);
  const dash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cursor.current = { x: innerWidth / 2, y: innerHeight / 2 };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rx = 0, ry = 0, tx = 0, ty = 0, raf = 0;
    const mv = (e: PointerEvent) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      const r = hero.current!.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const tick = () => {
      rx += (tx - rx) * 0.08; ry += (ty - ry) * 0.08;
      if (dash.current) dash.current.style.transform = `perspective(1400px) rotateY(${(rx * 4.5).toFixed(2)}deg) rotateX(${(-ry * 4).toFixed(2)}deg)`;
      hero.current?.style.setProperty("--px", rx.toFixed(3));
      hero.current?.style.setProperty("--py", ry.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    addEventListener("pointermove", mv);
    if (!reduce) raf = requestAnimationFrame(tick);
    return () => { removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="lp">
      <section className="lp-hero" ref={hero}>
        <nav className="lp-nav" aria-label="Utama">
          <Brand size={30} />
          <div className="lp-links">
            <a href="#manfaat">Manfaat</a><a href="#manfaat">Cara kerja</a><a href="#manfaat">Untuk lembaga</a>
          </div>
          <div className="lp-nav-cta">
            <Link href="/lembaga/masuk" className="lp-ghost">Untuk lembaga</Link>
            <Link href="/masuk" className="lp-btn">Mulai</Link>
          </div>
        </nav>
        <h1>Perbaiki rumah,<br />selangkah demi selangkah</h1>
        <p className="lp-sub">Tapak membantu pemilik rumah memperbaiki rumah tak layak huni secara bertahap, dan menghubungkannya dengan lembaga pendana dari penilaian sampai selesai.</p>
        <div className="lp-cta">
          <Link href="/masuk" className="lp-btn big">Mulai sekarang</Link>
          <a href="#manfaat" className="lp-ghost big">Lihat caranya</a>
        </div>
        <div className="lp-dash-wrap" ref={dash}><Dashboard /></div>
        <Grass cursor={cursor} className="hero" />
        <div className="lp-marquee" aria-label="Untuk siapa Tapak">
          <div>
            {[0, 1].map((k) => (
              <ul key={k} aria-hidden={k === 1}>{AUDIENCE.map((a) => <li key={a}>{a}</li>)}</ul>
            ))}
          </div>
        </div>
      </section>
      <Cards cursor={cursor} />
      <footer className="lp-foot">
        <Brand size={26} />
        <span>Tapak tidak menyimpan uang dan tidak menilai kelayakan kredit. Berkas adalah dokumentasi, bukan keputusan pendanaan.</span>
        <span>© 2026 Tapak · trytapak.com</span>
      </footer>
    </div>
  );
}
