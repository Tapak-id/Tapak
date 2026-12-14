import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { SideNav, type NavItem } from "./SideNav";

export function Shell({ title, items, children }: { title: string; items: NavItem[]; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label="TAPAK beranda"><Logo /></Link>
          <span className="text-sm font-semibold text-muted">{title}</span>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[230px_1fr]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <SideNav items={items} />
        </aside>
        <main id="konten" className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
