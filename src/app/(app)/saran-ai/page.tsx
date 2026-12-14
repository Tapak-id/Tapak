"use client";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { Screen, Tag } from "@/components/mobile";
import { pisahTemuan } from "@/lib/confidence";
import { temuanAi } from "@/lib/demo";
import { useJourney } from "@/lib/journey";

const dilabel = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  const { yakin, tanya } = pisahTemuan(temuanAi);
  const daftar = [...tanya, ...yakin];
  const dikonfirmasi = Object.keys(j.jawabanAi).length;
  const jawab = (id: string, v: "ya" | "ubah" | "manual") => set({ jawabanAi: { ...j.jawabanAi, [id]: v } });
  return (
    <Screen title="Saran AI" back="/foto" actions={<button className="btn" onClick={() => router.push("/rencana")}>Konfirmasi dan simpan</button>}>
      <div className="flex items-center justify-between">
        <span className="t-head">AI melihat di fotomu</span>
        <Tag>{dikonfirmasi} dari {daftar.length} dikonfirmasi</Tag>
      </div>
      <p className="t-sec m-0">Kamu yang memutuskan. AI hanya menyarankan. Bagian yang kurang jelas dicek tukang di lokasi.</p>
      <ul className="card m-0 list-none p-0">
        {daftar.map((t) => {
          const j2 = j.jawabanAi[t.id];
          const kurang = tanya.includes(t);
          return (
            <li key={t.id} className="row">
              <div className="flex flex-col">
                <span className="t-sec">{kurang ? "AI kurang yakin, mohon dicek" : "AI melihat"} · {dilabel(t.bagian.replace("_", " "))}</span>
                <span className="t-head">{dilabel(t.label)}</span>
              </div>
              {j2 ? <span className="tag solid"><Check size={13} aria-hidden />{j2 === "ya" ? "Dikonfirmasi" : j2 === "ubah" ? "Diubah" : "Isi sendiri"}</span> : (
                <div className="flex gap-1.5">
                  <button className="btn-s fill" onClick={() => jawab(t.id, "ya")}>Ya</button>
                  <button className="btn-s" onClick={() => jawab(t.id, "ubah")}>Ubah</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}
