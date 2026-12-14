import { Camera, ScanSearch, Wallet, BadgeCheck, History, LayoutDashboard } from "lucide-react";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";

const items = [
  { href: "/rumah", label: "Ringkasan", icon: <LayoutDashboard size={18} aria-hidden />, exact: true },
  { href: "/rumah/penilaian", label: "Penilaian rumah", icon: <Camera size={18} aria-hidden /> },
  { href: "/rumah/hasil-ai", label: "Hasil penilaian AI", icon: <ScanSearch size={18} aria-hidden /> },
  { href: "/rumah/pendanaan", label: "Pendanaan bertahap", icon: <Wallet size={18} aria-hidden /> },
  { href: "/rumah/verifikasi", label: "Verifikasi perbaikan", icon: <BadgeCheck size={18} aria-hidden /> },
  { href: "/rumah/riwayat", label: "Riwayat renovasi", icon: <History size={18} aria-hidden /> },
];

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell title="Aplikasi pemilik rumah" items={items}>{children}</Shell>;
}
