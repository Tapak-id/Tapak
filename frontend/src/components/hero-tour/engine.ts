// Mesin tur: kamera, kursor, dan helper. Murni DOM + Web Animations API, tanpa dependensi.
// Semua koordinat dalam "piksel demo" (frame 1000 x H); faktor skala frame ke layar = k.
export const LANDSCAPE = { w: 620, h: 900 };
export const PORTRAIT = { w: 400, h: 800 };
export const LAPTOP = { w: 1260, h: 820 };
export type Dims = { w: number; h: number };
export const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

export type Box = { x: number; y: number; w: number; h: number };
export class AbortTour extends Error { constructor() { super("tour aborted"); } }

export function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((res, rej) => {
    if (signal.aborted) return rej(new AbortTour());
    const done = () => { clearTimeout(t); rej(new AbortTour()); };
    const t = setTimeout(() => { signal.removeEventListener("abort", done); res(); }, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}

// Animasikan transform; saat abort, bekukan di posisi sekarang (commitStyles) lalu lempar AbortTour.
function tween(el: HTMLElement, to: string, ms: number, signal: AbortSignal) {
  return new Promise<void>((res, rej) => {
    if (signal.aborted) return rej(new AbortTour());
    const a = el.animate([{ transform: getComputedStyle(el).transform }, { transform: to }], { duration: ms, easing: EASE, fill: "forwards" });
    const stop = () => { try { a.commitStyles(); } catch { /* elemen lepas */ } a.cancel(); rej(new AbortTour()); };
    signal.addEventListener("abort", stop, { once: true });
    a.finished.then(() => {
      signal.removeEventListener("abort", stop);
      el.style.transform = to; a.cancel(); res();
    }, () => { /* dibatalkan */ });
  });
}

export function createEngine(o: {
  inner: HTMLElement; stage: HTMLElement; scroller: HTMLElement; cursor: HTMLElement; ripple: HTMLElement; byTour: { current: boolean }; dims: { current: Dims };
}) {
  const { inner, stage, scroller, cursor, ripple, byTour, dims } = o;
  const k = () => inner.getBoundingClientRect().width / dims.current.w;
  const camState = () => { const m = new DOMMatrix(getComputedStyle(stage).transform); return { s: m.a, x: m.e, y: m.f }; };

  // Posisi elemen di dalam stage (tanpa pengaruh kamera yang sedang aktif dan skala frame).
  const place = (el: Element): Box => {
    const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(), f = k() * (sr.width / stage.offsetWidth);
    return { x: (r.left - sr.left) / f, y: (r.top - sr.top) / f, w: r.width / f, h: r.height / f };
  };

  const camera = {
    set(s = 1, x = 0, y = 0) { stage.getAnimations().forEach((a) => a.cancel()); stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`; },
    // box ke tengah frame; null = kembali ke scale 1. Translasi dibatasi supaya tepi frame tak terlihat.
    zoomTo(box: Box | null, scale: number, ms: number, signal: AbortSignal) {
      let s = 1, x = 0, y = 0;
      const W = stage.offsetWidth, H = stage.offsetHeight;
      if (box) {
        s = scale;
        x = Math.min(0, Math.max(W - W * s, W / 2 - (box.x + box.w / 2) * s));
        y = Math.min(0, Math.max(H - H * s, H / 2 - (box.y + box.h / 2) * s));
      }
      return tween(stage, `translate(${x}px, ${y}px) scale(${s})`, ms, signal);
    },
  };

  const cur = {
    set(x: number, y: number) { cursor.getAnimations().forEach((a) => a.cancel()); cursor.style.transform = `translate(${x}px, ${y}px)`; },
    show(on: boolean) { cursor.style.opacity = on ? "1" : "0"; },
    pos() { const m = new DOMMatrix(getComputedStyle(cursor).transform); return { x: m.e, y: m.f }; },
  };

  // Tengah elemen dalam piksel demo di layar frame (setelah kamera settle).
  const screenCenter = (el: Element) => {
    const r = el.getBoundingClientRect(), ir = inner.getBoundingClientRect(), f = k();
    return { x: (r.left + r.width / 2 - ir.left) / f, y: (r.top + r.height / 2 - ir.top) / f };
  };

  async function pointAt(el: Element, ms: number, signal: AbortSignal) {
    const p = screenCenter(el);
    cur.show(true);
    await tween(cursor, `translate(${p.x}px, ${p.y}px)`, ms, signal);
  }

  async function click(el: HTMLElement, signal: AbortSignal) {
    const tip = cursor.firstElementChild as HTMLElement;
    const p = cur.pos();
    ripple.style.transform = `translate(${p.x}px, ${p.y}px)`;
    ripple.animate([{ transform: `translate(${p.x}px, ${p.y}px) scale(.2)`, opacity: 0.55 }, { transform: `translate(${p.x}px, ${p.y}px) scale(1)`, opacity: 0 }], { duration: 520, easing: "ease-out" });
    tip.animate([{ transform: "scale(1)" }, { transform: "scale(.82)" }, { transform: "scale(1)" }], { duration: 160, easing: "ease-in-out" });
    await sleep(110, signal);
    byTour.current = true;
    try { el.click(); } finally { byTour.current = false; }
  }

  async function waitFor(selector: string, signal: AbortSignal, ms = 6000) {
    const t0 = performance.now();
    for (;;) {
      const el = stage.querySelector<HTMLElement>(selector);
      if (el) return el;
      if (performance.now() - t0 > ms) throw new Error(`tur: elemen ${selector} tidak muncul`);
      await sleep(50, signal);
    }
  }

  // Gulir layar HP supaya elemen berada di tengah, tunggu sampai berhenti.
  async function reveal(el: Element, signal: AbortSignal) {
    const r = el.getBoundingClientRect(), sc = scroller.getBoundingClientRect(), f = k() * (stage.getBoundingClientRect().width / stage.offsetWidth);
    const delta = (r.top + r.height / 2 - (sc.top + sc.height / 2)) / f;
    const top = Math.max(0, Math.min(scroller.scrollHeight - scroller.clientHeight, scroller.scrollTop + delta));
    if (Math.abs(top - scroller.scrollTop) < 2) return;
    scroller.scrollTo({ top, behavior: "smooth" });
    let last = -1, still = 0;
    const t0 = performance.now();
    while (still < 4 && performance.now() - t0 < 1200) {
      await sleep(40, signal);
      still = Math.abs(scroller.scrollTop - last) < 0.5 ? still + 1 : 0; last = scroller.scrollTop;
    }
  }

  const pad = (b: Box, p: number): Box => ({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p });

  return { place, camera, cursor: cur, camState, portrait: () => dims.current.w < 500, pointAt, click, waitFor, reveal, pad, sleep };
}
export type Engine = ReturnType<typeof createEngine>;
