import { Bell, Building2, Camera, CheckSquare, CircleDollarSign, Clock, FileDown, FileText, Home, Image as Img, ShoppingCart, UsersRound, Wrench, KeyRound } from "lucide-react";
import Link from "next/link";
import { Screen } from "@/components/mobile";

const fase = [["Kenali", "#0050FD"], ["Rencanakan", "#5E93FF"], ["Danai", "#0B1F6B"], ["Kerjakan", "#9DBBFF"], ["Rawat", "#D4E1FF"]];
const menu = [
  { href: "/data", label: "Data rumah", icon: Home },
  { href: "/foto", label: "Foto dan saran AI", icon: Camera },
  { href: "/berkas", label: "Berkas saya", icon: FileText },
  { href: "/rencana", label: "Rencana perbaikan", icon: Wrench },
  { href: "/cek-lokasi", label: "Cek lokasi", icon: CheckSquare },
  { href: "/dana", label: "Rencana dana", icon: CircleDollarSign },
  { href: "/lembaga-cocok", label: "Lembaga cocok", icon: Building2 },
  { href: "/keputusan", label: "Keputusan dana", icon: CheckSquare },
  { href: "/serah-terima", label: "Serah terima", icon: KeyRound },
  { href: "/belanja", label: "Daftar belanja", icon: ShoppingCart },
  { href: "/tahap/1", label: "Foto sesudah", icon: Img },
  { href: "/riwayat", label: "Riwayat", icon: Clock },
  { href: "/pdf", label: "Unduh PDF", icon: FileDown },
  { href: "/permintaan", label: "Permintaan pembaruan", icon: Bell, badge: 1 },
  { href: "/pendamping", label: "Mode pendamping", icon: UsersRound },
];

export default function Page() {
  return (
    <Screen brand>
      <Link href="/berkas" className="card hero flex flex-col gap-0.5 px-[18px] py-3.5">
        <span className="t-title" style={{ fontSize: 22 }}>Halo!</span>
        <span className="t-sec">Rumah, RT 05 · Versi 1 · Dicek</span>
      </Link>
      <span className="t-head">Menu</span>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-text2" aria-label="Fase perjalanan">
        {fase.map(([n, c]) => <span key={n} className="flex items-center gap-1"><i className="block h-2 w-2 rounded-full" style={{ background: c }} />{n}</span>)}
      </div>
      <nav aria-label="Menu" className="grid grid-cols-3 gap-x-2 gap-y-3">
        {menu.map(({ href, label, icon: I, badge }) => (
          <Link key={href} href={href} className="relative flex flex-col items-center gap-1.5 text-center text-xs font-semibold">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-navy shadow-[var(--shadow)]"><I size={24} aria-hidden /></span>
            {label}
            {badge && <span className="absolute right-4 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-navy text-[11px] text-white">{badge}</span>}
          </Link>
        ))}
      </nav>
    </Screen>
  );
}
