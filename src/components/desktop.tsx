"use client";
import { BarChart3, ClipboardCheck, FileText, History, ImageIcon, ListChecks, RefreshCw, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Brand } from "./Mascot";

const items = [
  { href: "/lembaga/berkas", label: "Berkas", icon: FileText },
  { href: "/lembaga/program", label: "Program", icon: ListChecks },
  { href: "/lembaga/pengajuan", label: "Tinjau pengajuan", icon: ClipboardCheck },
  { href: "/lembaga/verifikasi", label: "Verifikasi tahap", icon: ImageIcon },
  { href: "/lembaga/laporan", label: "Laporan program", icon: BarChart3 },
  { href: "/lembaga/permintaan", label: "Permintaan pembaruan", icon: RefreshCw },
  { href: "/lembaga/akses", label: "Riwayat akses", icon: History },
  { href: "/lembaga/pengaturan", label: "Pengaturan", icon: Settings },
];

export function DesktopShell({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-dvh" style={{ background: "var(--bg)" }}>
      <aside className="sticky top-0 flex h-dvh w-[256px] flex-none flex-col bg-white p-4 max-lg:w-[72px]">
        <div className="mb-6 px-2 pt-2"><Brand /></div>
        <nav aria-label="Menu lembaga" className="flex flex-col gap-1">
          {items.map(({ href, label, icon: Icon }) => {
            const on = path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} title={label}
                className={`flex min-h-11 items-center gap-3 rounded-[14px] px-3.5 text-sm font-semibold ${on ? "bg-blue-soft text-blue" : "text-text2 hover:bg-blue-soft/50"}`}>
                <Icon size={18} aria-hidden className="flex-none" />
                <span className="max-lg:sr-only">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-[14px] bg-blue-soft p-3 max-lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">LZ</span>
          <span className="flex flex-col text-sm"><b>Lembaga Z</b><span className="text-xs text-text2">Verifikator</span></span>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-8 max-md:p-4">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="t-title m-0">{title}</h1>
          {action}
        </div>
        <main id="konten">{children}</main>
      </div>
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="card stat">
      <span className="t-sec">{label}</span>
      <b>{value}</b>
    </div>
  );
}

export function Table({ cols, head, children }: { cols: string; head: string[]; children: ReactNode }) {
  return (
    <div className="card" role="table">
      <div className="tr th" role="row" style={{ gridTemplateColumns: cols }}>{head.map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
      {children}
    </div>
  );
}
