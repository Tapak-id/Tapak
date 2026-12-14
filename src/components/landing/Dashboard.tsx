"use client";
import { useRef, useState } from "react";
import { Mascot } from "../Mascot";

type N = { id: string; x: number; y: number; kind: string; title: string; sub: string };
const INIT: N[] = [
  { id: "a", x: 6, y: 5, kind: "Pemicu", title: "Berkas rumah dibuat", sub: "Pemilik rumah selesai mengisi data" },
  { id: "b", x: 30, y: 17, kind: "Periksa", title: "Cek foto & lokasi", sub: "Foto cukup terang, titik di rumah" },
  { id: "c", x: 56, y: 6, kind: "Susun", title: "Rencana & rentang biaya", sub: "Tahap diurut: aman, sehat, nyaman" },
];
const U = (n: number) => `calc(var(--u) * ${n})`;
const W = 20, H = 6.4; // ukuran kartu langkah (u)

export default function Dashboard() {
  const [nodes, setNodes] = useState(INIT);
  const [hist, setHist] = useState<N[][]>([]);
  const [fut, setFut] = useState<N[][]>([]);
  const [zoom, setZoom] = useState(100);
  const [on, setOn] = useState(false);
  const [saved, setSaved] = useState(true);
  const drag = useRef<{ id: string; ox: number; oy: number; before: N[]; scale: number } | null>(null);
  const pane = useRef<HTMLDivElement>(null);

  const mark = () => { setSaved(false); setTimeout(() => setSaved(true), 900); };
  const down = (e: React.PointerEvent, n: N) => {
    const u = parseFloat(getComputedStyle(pane.current!).getPropertyValue("--u")) || 10;
    drag.current = { id: n.id, ox: e.clientX / u / (zoom / 100) - n.x, oy: e.clientY / u / (zoom / 100) - n.y, before: nodes, scale: u };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const x = Math.min(70, Math.max(0, e.clientX / d.scale / (zoom / 100) - d.ox));
    const y = Math.min(24, Math.max(0, e.clientY / d.scale / (zoom / 100) - d.oy));
    setNodes((ns) => ns.map((n) => (n.id === d.id ? { ...n, x, y } : n)));
  };
  const up = () => { const d = drag.current; if (!d) return; drag.current = null; setHist((h) => [...h, d.before]); setFut([]); mark(); };
  const undo = () => { const p = hist.at(-1); if (!p) return; setFut((f) => [...f, nodes]); setNodes(p); setHist((h) => h.slice(0, -1)); mark(); };
  const redo = () => { const p = fut.at(-1); if (!p) return; setHist((h) => [...h, nodes]); setNodes(p); setFut((f) => f.slice(0, -1)); mark(); };
  const reset = () => { if (nodes !== INIT) { setHist((h) => [...h, nodes]); setFut([]); } setNodes(INIT); setZoom(100); mark(); };

  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const link = (a: N, b: N) => {
    const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, mx = (x1 + x2) / 2;
    return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
  };

  return (
    <div className="lp-dash" ref={pane}>
      <aside className="lp-side">
        <div className="lp-side-brand"><Mascot size={22} /><b>Tapak</b></div>
        {["Berkas rumah", "Alur kerja", "Rencana", "Pendanaan", "Laporan"].map((t, i) => (
          <span key={t} className={i === 1 ? "on" : ""}>{t}</span>
        ))}
      </aside>
      <div className="lp-main">
        <div className="lp-topbar">
          <div><small>Alur kerja</small><b>Dari berkas sampai rencana</b></div>
          <span className="lp-save">{saved ? "Tersimpan baru saja" : "Menyimpan…"}</span>
          <button type="button" className={`lp-pub ${on ? "on" : ""}`} onClick={() => { setOn(!on); mark(); }} aria-pressed={on}>
            <i /> {on ? "Aktif" : "Aktifkan"}
          </button>
        </div>
        <div className="lp-canvas">
          <div className="lp-tools">
            <button type="button" onClick={undo} disabled={!hist.length} aria-label="Urungkan">↶</button>
            <button type="button" onClick={redo} disabled={!fut.length} aria-label="Ulangi">↷</button>
            <button type="button" onClick={reset} aria-label="Setel ulang">⟲</button>
            <span />
            <button type="button" onClick={() => setZoom((z) => Math.max(60, z - 10))} aria-label="Perkecil">−</button>
            <em>{zoom}%</em>
            <button type="button" onClick={() => setZoom((z) => Math.min(110, z + 10))} aria-label="Perbesar">+</button>
          </div>
          <div className="lp-stage" style={{ transform: `scale(${zoom / 100})` }}>
            <svg className="lp-wires" viewBox="0 0 90 36" preserveAspectRatio="none" aria-hidden="true">
              <path d={link(by.a, by.b)} /><path d={link(by.b, by.c)} />
            </svg>
            {nodes.map((n) => (
              <div key={n.id} className="lp-node" style={{ left: U(n.x), top: U(n.y) }}
                onPointerDown={(e) => down(e, n)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <small>{n.kind}</small><b>{n.title}</b><span>{n.sub}</span>
              </div>
            ))}
            <div className="lp-pill" style={{ left: U(by.b.x + 3), top: U(by.b.y + 8) }}>Berhenti dan minta kelengkapan</div>
          </div>
        </div>
      </div>
    </div>
  );
}
