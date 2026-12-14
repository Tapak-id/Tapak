"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Hero, Screen } from "@/components/mobile";

export default function Page() {
  const [d, setD] = useState<string[]>(Array(6).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const set = (i: number, val: string) => {
    const ch = val.replace(/\D/g, "").slice(-1);
    setD((s) => s.map((x, k) => (k === i ? ch : x)));
    if (ch && i < 5) refs.current[i + 1]?.focus();
  };
  const ok = d.every(Boolean);
  return (
    <Screen brand actions={<button className="btn" disabled={!ok} onClick={() => router.push("/mulai")}>Lanjut</button>}>
      <Hero center title="Masukkan kode" text="Kami kirim kode 6 angka ke teleponmu." />
      <div className="flex justify-center gap-2" role="group" aria-label="Kode 6 angka">
        {d.map((x, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1}
            aria-label={`Angka ${i + 1}`} value={x} onChange={(e) => set(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === "Backspace" && !x && i > 0) refs.current[i - 1]?.focus(); }}
            className="h-14 w-11 rounded-2xl border-0 bg-white text-center text-xl font-semibold shadow-[var(--shadow)]" />
        ))}
      </div>
      <p className="t-sec m-0 text-center">Hanya kamu yang bisa membuka berkasmu. Tidak ada yang melihat sebelum kamu mengizinkan.</p>
    </Screen>
  );
}
