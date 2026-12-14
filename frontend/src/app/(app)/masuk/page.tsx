"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Hero, PrimaryLink, Screen, Seg } from "@/components/mobile";
import { api, ApiError, LIVE } from "@/lib/api";
import { useJourney } from "@/lib/journey";

export default function Page() {
  const [mode, setMode] = useState("Telepon");
  const [v, setV] = useState("");
  const { j, set } = useJourney();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const ok = mode === "Telepon" ? /^\+?\d{9,15}$/.test(v.replace(/[\s-]/g, "")) : /^\S+@\S+\.\S+$/.test(v);
  const kirim = async () => {
    set({ telepon: v });
    if (!LIVE) return router.push("/otp");
    setBusy(true); setErr("");
    try {
      const r = await api.otpRequest(v, j.kodeWilayah || undefined);
      if (r.dev_code) sessionStorage.setItem("tapak-dev-code", r.dev_code);
      router.push("/otp");
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Gagal mengirim kode."); }
    finally { setBusy(false); }
  };
  const emailBelum = LIVE && mode === "Email";
  return (
    <Screen brand actions={<>
      <button className="btn" disabled={!ok || busy || emailBelum} onClick={kirim}>Kirim kode</button>
      <PrimaryLink href="/kode" outline>Punya kode dari RT atau pendamping</PrimaryLink>
    </>}>
      <Hero center title="Selamat datang" text="Simpan berkas rumahmu di satu tempat. Masuk dengan nomor telepon atau email." />
      <Seg items={["Telepon", "Email"]} value={mode} onChange={(m) => { setMode(m); setV(""); }} />
      <input className="field" aria-label={mode} inputMode={mode === "Telepon" ? "tel" : "email"} autoComplete={mode === "Telepon" ? "tel" : "email"}
        placeholder={mode === "Telepon" ? "+62 8xx xxxx xxxx" : "nama@email.com"} value={v} onChange={(e) => setV(e.target.value)} />
      <p className="t-sec m-0" role={err ? "alert" : undefined}>{err || (emailBelum ? "Masuk dengan email belum tersedia. Pakai nomor telepon." : "Kami kirim kode 6 angka. Tidak perlu hafal kata sandi.")}</p>
    </Screen>
  );
}
