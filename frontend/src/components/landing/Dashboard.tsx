"use client";
import { useRef, useState } from "react";
import { ASSET } from "./assets";

const U = (n: number) => `calc(var(--u) * ${n})`;
type Id = "t" | "s" | "v";
type Pos = Record<Id, { x: number; y: number }>;
const INIT: Pos = { t: { x: 5, y: 17 }, s: { x: 38, y: 8 }, v: { x: 38, y: 24 } };
const SIZE: Record<Id, { w: number; h: number }> = { t: { w: 23, h: 8.6 }, s: { w: 25, h: 4.2 }, v: { w: 23, h: 8.6 } };
const AREA = { w: 80.5, h: 41.1 };

const I = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  flow: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.5 6H14a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8" transform="translate(0 -4) scale(1 .85)" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3" /></>,
  tpl: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" />,
};
const Ic = ({ d, s = 1.6 }: { d: React.ReactNode; s?: number }) => (
  <svg viewBox="0 0 24 24" width={`calc(var(--u) * ${s})`} height={`calc(var(--u) * ${s})`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const Avatar = ({ i, size }: { i: number; size: number }) => (
  <span className="lp-av" style={{ width: U(size), height: U(size), backgroundImage: `url(${ASSET.avatars})`, backgroundSize: "300% 200%", backgroundPosition: `${(i % 3) * 50}% ${Math.floor(i / 3) * 100}%` }} />
);

export default function Dashboard() {
  const [pos, setPos] = useState<Pos>(INIT);
  const [zoom, setZoom] = useState(80);
  const [held, setHeld] = useState<Id | null>(null);
  const [hint, setHint] = useState(true);
  const [saved, setSaved] = useState(true);
  const [pub, setPub] = useState(false);
  const drag = useRef<{ id: Id; px: number; py: number; ox: number; oy: number; u: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const root = useRef<HTMLDivElement>(null);

  const down = (e: React.PointerEvent, id: Id) => {
    const u = parseFloat(getComputedStyle(root.current!).getPropertyValue("--u")) || 10;
    drag.current = { id, px: e.clientX, py: e.clientY, ox: pos[id].x, oy: pos[id].y, u };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setHeld(id); setHint(false); clearTimeout(timer.current);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const k = d.u * (zoom / 100), sz = SIZE[d.id];
    const x = Math.min(AREA.w / (zoom / 100) - sz.w, Math.max(0, d.ox + (e.clientX - d.px) / k));
    const y = Math.min(AREA.h / (zoom / 100) - sz.h, Math.max(0, d.oy + (e.clientY - d.py) / k));
    setPos((p) => ({ ...p, [d.id]: { x, y } }));
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null; setHeld(null); setSaved(false);
    timer.current = setTimeout(() => setSaved(true), 900);
  };
  const reset = () => { setPos(INIT); setZoom(80); };

  const t = pos.t, s = pos.s, v = pos.v;
  const cx = (a: { x: number; y: number }, w: number, h: number, side: "r" | "l") => [(a.x + (side === "r" ? w : 0)) * 10, (a.y + h / 2) * 10];
  const curve = (from: number[], to: number[]) => { const mx = (from[0] + to[0]) / 2; return `M${from[0]} ${from[1]} C${mx} ${from[1]} ${mx} ${to[1]} ${to[0]} ${to[1]}`; };
  const from = cx(t, SIZE.t.w, SIZE.t.h, "r");

  const node = (id: Id, cls: string, children: React.ReactNode) => (
    <div className={`lp-node ${cls} ${held === id ? "held" : ""}`} style={{ left: U(pos[id].x), top: U(pos[id].y), width: U(SIZE[id].w), height: U(SIZE[id].h) }}
      onPointerDown={(e) => down(e, id)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{children}</div>
  );

  return (
    <div className="lp-dash" ref={root}>
      <aside className="lp-side">
        <div className="lp-side-top"><b>Tapak</b><Ic d={<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></>} s={1.6} /></div>
        <div className="lp-search"><Ic d={<><circle cx="11" cy="11" r="6" /><path d="M20 20l-4-4" /></>} s={1.4} /><span>Cari…</span><kbd>⌘ F</kbd></div>
        <small>RINGKASAN</small>
        {[["Beranda", I.home], ["Alur kerja", I.flow], ["Berkas", I.key], ["Templat", I.tpl]].map(([t, ic], i) => (
          <a key={t as string} className={i === 1 ? "on" : ""}><Ic d={ic as React.ReactNode} />{t as string}</a>
        ))}
      </aside>
      <div className="lp-main">
        <div className="lp-topbar">
          <span className="lp-crumb">Proyek / Perbaikan Rumah / <b>Semua Alur</b></span>
          <span className="lp-round"><Ic d={I.chat} s={1.6} /></span>
          <span className="lp-round"><Ic d={I.bell} s={1.6} /></span>
          <span className="lp-ai">Saran AI ✧</span>
          <Avatar i={0} size={3.4} />
        </div>
        <div className="lp-canvas">
          <div className="lp-board" style={{ transform: `scale(${zoom / 100})` }}>
            <svg className="lp-wires" viewBox={`0 0 ${AREA.w * 10} ${AREA.h * 10}`} width={U(AREA.w)} height={U(AREA.h)} aria-hidden="true">
              <path d={curve(from, cx(s, SIZE.s.w, SIZE.s.h, "l"))} />
              <path d={curve(from, cx(v, SIZE.v.w, SIZE.v.h, "l"))} />
            </svg>
            {node("t", "card", <><div className="hd lilac"><span>Pemicu</span><i>⋮</i></div><p>Berkas rumah baru dibuat</p></>)}
            {node("s", "pill", <><span className="stop" /> Berhenti & minta kelengkapan</>)}
            {node("v", "card", <><div className="hd"><span>Validasi</span><i>⋮</i></div><p>Cek foto & lokasi</p></>)}
          </div>
          <div className="lp-titlebar">
            <b>← Alur Pengajuan Rumah</b><em>DRAFT</em>
            <span className="grow" />
            <span className="lp-saved">{saved ? "⟳ Tersimpan baru saja" : "⟳ Menyimpan…"}</span>
            <span className="lp-avs"><Avatar i={1} size={2.8} /><Avatar i={2} size={2.8} /><Avatar i={3} size={2.8} /></span>
            <span className="lp-div" />
            <button type="button" className="o">Simpan Draf</button>
            <button type="button" className={`k ${pub ? "ok" : ""}`} onClick={() => setPub(!pub)}>{pub ? "Terbit ✓" : "Terbitkan"}</button>
            <i>⋮</i>
          </div>
          <div className="lp-undo"><button type="button" aria-label="Setel ulang" onClick={reset}>↶</button><button type="button" aria-label="Ulangi" disabled>↷</button></div>
          <div className="lp-zoom"><button type="button" aria-label="Perkecil" onClick={() => setZoom((z) => Math.max(60, z - 10))}>−</button><span>{zoom}%</span><button type="button" aria-label="Perbesar" onClick={() => setZoom((z) => Math.min(110, z + 10))}>+</button></div>
          <div className={`lp-hint ${hint ? "" : "off"}`}>✥ Geser langkahnya</div>
          <div className="lp-panel">
            <div className="ph"><span className="dot" /><b>Validasi</b><i>×</i></div>
            <div className="fld">Cek foto & lokasi <i>✎</i></div>
            <b className="nx">Langkah berikut</b>
            <div className="fld">Beri tahu pendamping <i>⌄</i></div>
          </div>
        </div>
      </div>
    </div>
  );
}
