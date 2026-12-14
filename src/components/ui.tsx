import Link from "next/link";
import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white p-5 shadow-sm ${className}`}>{children}</div>;
}

const tones = {
  brand: "bg-brand-soft text-brand-dark",
  clay: "bg-clay-soft text-clay",
  ok: "bg-green-100 text-ok",
  warn: "bg-amber-100 text-warn",
  bad: "bg-red-100 text-bad",
  gray: "bg-surface text-muted",
} as const;

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function PageHeader({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-wider text-clay">{eyebrow}</p>}
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
      {lead && <p className="mt-2 max-w-2xl text-base text-muted">{lead}</p>}
    </header>
  );
}

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" }) {
  const cls =
    variant === "primary"
      ? "bg-brand text-white hover:bg-brand-dark"
      : "border border-line bg-white text-ink hover:bg-surface";
  return (
    <Link href={href} className={`tap inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${cls}`}>
      {children}
    </Link>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-3xl font-bold text-brand">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}
