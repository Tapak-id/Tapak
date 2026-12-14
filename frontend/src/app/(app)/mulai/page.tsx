import { Check } from "lucide-react";
import { Hero, PrimaryLink, Screen } from "@/components/mobile";

const poin = [
  ["Berkas ini milikmu", "Kamu yang pegang, bukan kami."],
  ["Kamu yang pilih siapa yang melihat", "Izinkan atau cabut lembaga kapan saja."],
  ["Ini bukan keputusan", "Berkas ini tidak menyatakan kamu layak atau tidak."],
];

export default function Page() {
  return (
    <Screen brand actions={<PrimaryLink href="/izin">Saya mengerti</PrimaryLink>}>
      <Hero title="Sebelum membuka." text="Tiga hal yang perlu kamu tahu." />
      <div className="card">
        {poin.map(([t, s]) => (
          <div key={t} className="row" style={{ justifyContent: "flex-start", alignItems: "flex-start" }}>
            <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-blue-soft text-blue"><Check size={14} aria-hidden /></span>
            <div className="flex flex-col"><span className="t-head">{t}</span><span className="t-sec">{s}</span></div>
          </div>
        ))}
      </div>
    </Screen>
  );
}
