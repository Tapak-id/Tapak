"use client";
import { Camera, FileText, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/pendamping/foto", label: "Tambah foto", icon: Camera },
  { href: "/pendamping", label: "Berkas", icon: FileText, exact: true },
  { href: "/pendamping/akun", label: "Akun", icon: User },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu pendamping" className="flex flex-none bg-white px-2 pb-3 shadow-[0_-6px_20px_rgba(0,60,180,.08)]" style={{ borderRadius: "24px 24px 0 0" }}>
      {tabs.map(({ href, label, icon: I, exact }) => {
        const on = exact ? path === href || path.startsWith("/pendamping/") && !["/pendamping/foto", "/pendamping/akun", "/pendamping/cek"].some((p) => path.startsWith(p)) : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 pt-2 text-[13px] font-semibold ${on ? "text-blue" : "text-text2"}`}>
            <i className={`flex h-8 w-14 items-center justify-center rounded-2xl not-italic ${on ? "bg-blue-soft" : ""}`}><I size={20} aria-hidden /></i>{label}
          </Link>
        );
      })}
    </nav>
  );
}
