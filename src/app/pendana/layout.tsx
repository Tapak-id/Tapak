import { Users, Settings2, CheckSquare, Activity, FileBarChart } from "lucide-react";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";

const items = [
  { href: "/pendana", label: "Penyaringan rumah", icon: <Users size={18} aria-hidden />, exact: true },
  { href: "/pendana/program", label: "Program pendanaan", icon: <Settings2 size={18} aria-hidden /> },
  { href: "/pendana/persetujuan", label: "Persetujuan dana", icon: <CheckSquare size={18} aria-hidden /> },
  { href: "/pendana/pemantauan", label: "Pemantauan renovasi", icon: <Activity size={18} aria-hidden /> },
  { href: "/pendana/laporan", label: "Laporan dampak", icon: <FileBarChart size={18} aria-hidden /> },
];

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell title="Dashboard pendana" items={items}>{children}</Shell>;
}
