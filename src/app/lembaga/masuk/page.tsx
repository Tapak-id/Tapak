import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function Page() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4" style={{ background: "var(--bg)" }}>
      <form className="card hero flex w-full max-w-[420px] flex-col gap-3 p-8" action="/lembaga/berkas">
        <div className="flex flex-col items-center gap-1 text-center"><Mascot size={56} /><h1 className="t-title m-0">Masuk lembaga</h1><p className="t-sec m-0">Lihat berkas yang diizinkan pemilik untukmu.</p></div>
        <label className="flex flex-col gap-1 text-sm font-semibold">Email kerja<input className="field" type="email" autoComplete="username" placeholder="nama@lembaga.id" required /></label>
        <label className="flex flex-col gap-1 text-sm font-semibold">Kata sandi<input className="field" type="password" autoComplete="current-password" placeholder="Kata sandi" required /></label>
        <button className="btn" type="submit">Masuk</button>
        <Link href="/masuk" className="text-center text-sm font-semibold text-blue">Saya pemilik rumah</Link>
      </form>
    </div>
  );
}
