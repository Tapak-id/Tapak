"use client";
import { Brand } from "@/components/Mascot";
import { Screen } from "@/components/mobile";
import { rabTotal } from "@/lib/demo";
import { rentangJt } from "@/lib/format";

export default function Page() {
  return (
    <Screen title="Unduh PDF" back="/berkas" actions={<button className="btn" onClick={() => window.print()}>Unduh</button>}>
      <div className="card flex flex-col gap-3 px-5 py-5">
        <Brand size={28} />
        <h2 className="t-title m-0">Rumah, RT 05</h2>
        <span className="t-sec">Versi 1, 7 Des 2026</span>
        {[["Bahan atap", "Seng"], ["Dokumen tanah", "Girik"], ["Temuan", "dari foto"], ["Rencana perbaikan", `3 tahap, ${rentangJt(rabTotal.bawah, rabTotal.atas)}`], ["Status", "Dicek"]].map(([a, b]) => (
          <div key={a} className="flex justify-between gap-3 text-sm"><span className="t-sec">{a}</span><b>{b}</b></div>
        ))}
        <p className="t-sec m-0 mt-6">Bukan keputusan layak atau tidak.</p>
      </div>
    </Screen>
  );
}
