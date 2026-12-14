"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Hero, PrimaryLink, Screen, Seg } from "@/components/mobile";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const [mode, setMode] = useState("Telepon");
  const [v, setV] = useState("");
  const { set } = useJourney();
  const router = useRouter();
  const ok = mode === "Telepon" ? /^\+?\d{9,15}$/.test(v.replace(/[\s-]/g, "")) : /^\S+@\S+\.\S+$/.test(v);
  return (
    <Screen brand actions={<>
      <button className="btn" disabled={!ok} onClick={() => { set({ telepon: v }); router.push("/otp"); }}>Kirim kode</button>
      <PrimaryLink href="/kode" outline>Punya kode dari RT atau pendamping</PrimaryLink>
    </>}>
      <Hero center title="Selamat datang" text="Simpan berkas rumahmu di satu tempat. Masuk dengan nomor telepon atau email." />
      <Seg items={["Telepon", "Email"]} value={mode} onChange={(m) => { setMode(m); setV(""); }} />
      <input className="field" aria-label={mode} inputMode={mode === "Telepon" ? "tel" : "email"} autoComplete={mode === "Telepon" ? "tel" : "email"}
        placeholder={mode === "Telepon" ? "+62 8xx xxxx xxxx" : "nama@email.com"} value={v} onChange={(e) => setV(e.target.value)} />
      <p className="t-sec m-0">Kami kirim kode 6 angka. Tidak perlu hafal kata sandi.</p>
    </Screen>
  );
}
