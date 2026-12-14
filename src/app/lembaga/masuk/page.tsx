"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mascot } from "@/components/Mascot";
import { api, ApiError, LIVE, setToken } from "@/lib/api";

export default function Page() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function masuk(e: React.FormEvent<HTMLFormElement>) {
    if (!LIVE) return;
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    try {
      const r = await api.login(String(f.get("email")), String(f.get("password")));
      if (r.user.role !== "pendana") throw new ApiError(403, "Akun ini bukan akun lembaga.");
      setToken(r.token);
      router.push("/lembaga/berkas");
    } catch (x) { setErr(x instanceof ApiError ? x.message : "Gagal masuk."); }
    finally { setBusy(false); }
  }
  return (
    <div className="flex min-h-dvh items-center justify-center p-4" style={{ background: "var(--bg)" }}>
      <form className="card hero flex w-full max-w-[420px] flex-col gap-3 p-8" action="/lembaga/berkas" onSubmit={masuk}>
        <div className="flex flex-col items-center gap-1 text-center"><Mascot size={56} /><h1 className="t-title m-0">Masuk lembaga</h1><p className="t-sec m-0">Lihat berkas yang diizinkan pemilik untukmu.</p></div>
        <label className="flex flex-col gap-1 text-sm font-semibold">Email kerja<input className="field" name="email" type="email" autoComplete="username" placeholder="nama@lembaga.id" required /></label>
        <label className="flex flex-col gap-1 text-sm font-semibold">Kata sandi<input className="field" name="password" type="password" autoComplete="current-password" placeholder="Kata sandi" required /></label>
        {err && <p role="alert" className="t-sec m-0">{err}</p>}
        <button className="btn" type="submit" disabled={busy}>Masuk</button>
        <Link href="/masuk" className="text-center text-sm font-semibold text-blue">Saya pemilik rumah</Link>
      </form>
    </div>
  );
}
