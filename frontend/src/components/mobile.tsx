"use client";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand, Mascot } from "./Mascot";

// Bingkai HP: kolom 390 px di tengah, latar gradasi biru.
export function Screen({
  title, back, children, actions, brand, nav,
}: {
  title?: string; back?: string; children: ReactNode; actions?: ReactNode; brand?: boolean; nav?: ReactNode;
}) {
  return (
    <div className="flex justify-center" style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <div className="flex w-full max-w-[430px] flex-col" style={{ minHeight: "100dvh" }}>
        <header className="flex h-14 flex-none items-center gap-3 px-5 pt-6">
          {back && (
            <Link href={back} aria-label="Kembali" className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[var(--shadow)]">
              <ChevronLeft size={22} aria-hidden />
            </Link>
          )}
          {brand ? <Brand /> : <h1 className="t-head m-0">{title}</h1>}
        </header>
        <main id="konten" className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-4 pt-3">{children}</main>
        {actions && <div className="flex flex-none flex-col gap-2.5 px-5 pb-6 pt-3">{actions}</div>}
        {nav}
      </div>
    </div>
  );
}

export function Hero({ title, text, mascot = 48, center }: { title: ReactNode; text?: ReactNode; mascot?: number; center?: boolean }) {
  return (
    <div className={`card hero flex gap-3 px-[18px] py-4 ${center ? "flex-col items-center py-7 text-center" : "items-center"}`}>
      <Mascot size={center ? 96 : mascot} />
      <div className="flex flex-col gap-0.5">
        <span className={center ? "t-title" : "t-head"}>{title}</span>
        {text && <span className="t-sec">{text}</span>}
      </div>
    </div>
  );
}

export function Tag({ children, solid }: { children: ReactNode; solid?: boolean }) {
  return <span className={`tag ${solid ? "solid" : ""}`}>{children}</span>;
}

export function Row({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="row">
      <div className="flex min-w-0 flex-col">
        <span className="t-head">{title}</span>
        {sub && <span className="t-sec">{sub}</span>}
      </div>
      {right && <div className="flex-none text-right">{right}</div>}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="sw" onClick={() => onChange(!checked)} />;
}

export function PrimaryLink({ href, children, outline, tour }: { href: string; children: ReactNode; outline?: boolean; tour?: string }) {
  return <Link href={href} className={outline ? "btn-o" : "btn"} data-tour={tour}>{children}</Link>;
}

export function Seg({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {items.map((it) => (
        <button key={it} role="tab" aria-selected={it === value} type="button" onClick={() => onChange(it)} className={`tag ${it === value ? "solid" : ""}`} style={{ height: 36, padding: "0 16px", fontSize: 14 }}>
          {it}
        </button>
      ))}
    </div>
  );
}
