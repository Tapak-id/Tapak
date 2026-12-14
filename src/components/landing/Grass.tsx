"use client";
import { useEffect, useRef } from "react";
import { ASSET } from "./assets";

/**
 * Rumput di bawah hero. Dua jalur:
 *  1. Bila video/gambar di public/landing tersedia: WebGL chroma-key, bingkai dipilih oleh posisi kursor.
 *  2. Bila tidak: rumput prosedural di canvas 2D yang merunduk mengikuti kursor.
 * prefers-reduced-motion: gambar diam saja. Tanpa canvas: pita gradien hijau dari CSS.
 */
type Props = { cursor: React.MutableRefObject<{ x: number; y: number }>; className?: string; seed?: number };

const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}`;
const FS = `precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float m;
vec4 key(sampler2D t){vec4 c=texture2D(t,v);float d=c.b-max(c.r,c.g);float al=1.-smoothstep(.05,.26,d);
 vec3 rgb=c.rgb;rgb.b=min(rgb.b,max(rgb.r,rgb.g)+.02);return vec4(rgb*al,al);}
void main(){gl_FragColor=mix(key(a),key(b),m);}`;

export default function Grass({ cursor, className = "", seed = 1 }: Props) {
  const glRef = useRef<HTMLCanvasElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const glCv = glRef.current;
    const cv2 = cvRef.current;
    if (!glCv || !cv2) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let dead = false;
    const cleanups: (() => void)[] = [];

    const size = (cv: HTMLCanvasElement) => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      return { w: cv.width, h: cv.height, dpr };
    };

    function procedural() {
      const cv = cv2!;
      cv.style.display = "block";
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      let { w, h } = size(cv);
      const rnd = (() => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
      type Blade = { x: number; len: number; ph: number; hue: number; tip: boolean; wd: number };
      const make = (): Blade[] => Array.from({ length: 520 }, () => ({
        x: rnd(), len: 0.28 + rnd() * 0.62, ph: rnd() * 6.28, hue: rnd(), tip: rnd() > 0.82, wd: 0.7 + rnd() * 1.1,
      })).sort((a, b) => a.len - b.len);
      let blades = make();
      let sx = 0.5;
      const draw = (t: number) => {
        const rect = cv.getBoundingClientRect();
        const cx = (cursor.current.x - rect.left) / Math.max(1, rect.width);
        sx += ((reduce ? 0.5 : cx) - sx) * 0.08;
        ctx.clearRect(0, 0, w, h);
        for (const b of blades) {
          const bx = b.x * w;
          const base = h + 4;
          const top = base - b.len * h * 0.5 * (0.55 + 0.45 * Math.sin(b.x * 3.1 + 1));
          const near = Math.max(0, 1 - Math.abs(b.x - sx) * 3.2);
          const lean = reduce ? 0 : (sx - b.x) * 0.55 * near * h * 0.35 + Math.sin(t / 900 + b.ph + b.x * 6) * h * 0.02;
          const g = ctx.createLinearGradient(0, base, 0, top);
          g.addColorStop(0, `hsl(${150 + b.hue * 12} 62% ${16 + b.hue * 6}%)`);
          g.addColorStop(1, `hsl(${128 + b.hue * 20} 58% ${36 + b.hue * 16}%)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = b.wd * (w / 1440) * 3.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, base);
          ctx.quadraticCurveTo(bx + lean * 0.3, (base + top) / 2, bx + lean, top);
          ctx.stroke();
          if (b.tip) {
            ctx.fillStyle = "#FFD27A";
            ctx.beginPath();
            ctx.arc(bx + lean, top, (w / 1440) * 3.4, 0, 6.3);
            ctx.fill();
          }
        }
        if (!reduce) raf = requestAnimationFrame(draw);
      };
      const onResize = () => { ({ w, h } = size(cv)); blades = make(); if (reduce) draw(0); };
      addEventListener("resize", onResize);
      cleanups.push(() => removeEventListener("resize", onResize));
      draw(0);
    }

    async function webgl(): Promise<boolean> {
      const cv = glCv!;
      const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true });
      if (!gl) return false;
      const mk = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const pr = gl.createProgram()!;
      gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS));
      gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const tex = (src: TexImageSource) => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t!;
      };

      // Gambar diam lebih dulu, lewat shader yang sama.
      const still = await new Promise<HTMLImageElement | null>((res) => {
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = ASSET.still;
      });
      if (!still || dead) return false;
      const frames: WebGLTexture[] = [tex(still)];
      const ua = gl.getUniformLocation(pr, "a"), ub = gl.getUniformLocation(pr, "b"), um = gl.getUniformLocation(pr, "m");
      gl.uniform1i(ua, 0); gl.uniform1i(ub, 1);
      let sx = 0.5, looping = false;
      const draw = (t: number) => {
        const { w, h } = size(cv);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const rect = cv.getBoundingClientRect();
        const cx = (cursor.current.x - rect.left) / Math.max(1, rect.width);
        sx += ((frames.length < 2 || reduce ? 0.5 : cx) - sx) * 0.08;
        const idle = reduce ? 0 : (Math.sin(t / 1900) + Math.sin(t / 3100 + 2)) * 0.09;
        const f = Math.min(1, Math.max(0, sx + idle * (1 - Math.abs(sx - 0.5) * 1.2))) * (frames.length - 1);
        const i0 = Math.floor(f), i1 = Math.min(frames.length - 1, i0 + 1);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, frames[i0]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, frames[i1]);
        gl.uniform1f(um, f - i0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (looping) raf = requestAnimationFrame(draw);
      };
      draw(0);
      const onResize = () => draw(performance.now());
      addEventListener("resize", onResize);
      cleanups.push(() => removeEventListener("resize", onResize));

      if (!reduce) {
        // Putar video angin sekali (tersembunyi), simpan bingkai tiap ±0,12 dtk sebagai tekstur 1440×617.
        (async () => {
          try {
            const vid = document.createElement("video");
            vid.crossOrigin = "anonymous"; vid.muted = true; vid.playsInline = true; vid.preload = "auto"; vid.src = ASSET.video;
            await new Promise<void>((ok, no) => { vid.onloadeddata = () => ok(); vid.onerror = () => no(); });
            const c = document.createElement("canvas");
            c.width = 1440; c.height = 617;
            const c2 = c.getContext("2d")!;
            const got: WebGLTexture[] = [];
            for (let t = 0; t < vid.duration - 0.02 && !dead; t += 0.12) {
              vid.currentTime = t;
              await new Promise<void>((ok) => { vid.onseeked = () => ok(); });
              c2.drawImage(vid, 0, 0, c.width, c.height);
              got.push(tex(c));
            }
            if (got.length > 1 && !dead) { frames.length = 0; frames.push(...got); looping = true; raf = requestAnimationFrame(draw); }
          } catch { /* tetap gambar diam */ }
        })();
      }
      return true;
    }

    (async () => {
      let ok = false;
      try { ok = await webgl(); } catch { ok = false; }
      if (ok) glCv.style.display = "block";
      else if (!dead) procedural();
    })();

    return () => { dead = true; cancelAnimationFrame(raf); cleanups.forEach((f) => f()); };
  }, [cursor, seed]);

  return (
    <div className={`lp-grass ${className}`} aria-hidden="true">
      <canvas ref={glRef} style={{ display: "none" }} />
      <canvas ref={cvRef} style={{ display: "none" }} />
    </div>
  );
}
