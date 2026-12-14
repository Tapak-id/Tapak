"use client";
import { useRouter } from "next/navigation";
import { Screen, Switch } from "@/components/mobile";
import { useJourney } from "@/lib/journey";

const baris = [
  ["lokasiFoto", "Simpan lokasi foto", "Untuk mengecek foto sebelum dan sesudah."],
  ["saranAi", "Pakai foto untuk saran AI", "Kamu yang mengonfirmasi hasilnya."],
  ["penelitian", "Pakai data untuk penelitian", ""],
] as const;

export default function Page() {
  const { j, set } = useJourney();
  const router = useRouter();
  return (
    <Screen title="Izin penggunaan data" back="/mulai" actions={<button className="btn" onClick={() => router.push("/beranda")}>Simpan pilihan</button>}>
      <p className="t-sec m-0">Kamu pilih sendiri. Bisa diubah kapan saja.</p>
      <div className="card">
        {baris.map(([k, t, s]) => (
          <div key={k} className="row">
            <div className="flex flex-col"><span className="t-head">{t}</span>{s && <span className="t-sec">{s}</span>}</div>
            <Switch label={t} checked={j.izin[k]} onChange={(v) => set({ izin: { ...j.izin, [k]: v } })} />
          </div>
        ))}
      </div>
      <p className="t-sec m-0">Pilihan dicatat sesuai UU Pelindungan Data Pribadi.</p>
    </Screen>
  );
}
