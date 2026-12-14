import { PrimaryLink, Screen } from "@/components/mobile";
import { rab } from "@/lib/demo";
import { rentangJt } from "@/lib/format";

export default function Page() {
  const belanja = rab[0].baris.filter((b) => b.kode.startsWith("M"));
  return (
    <Screen title="Daftar belanja, Tahap 1" back="/serah-terima" actions={<PrimaryLink href="/bandingkan">Bandingkan harga 3 toko</PrimaryLink>}>
      <div className="card">
        {belanja.map((b) => (
          <div key={b.kode} className="row"><div className="flex flex-col"><span className="t-head">{b.uraian}</span><span className="t-sec">{b.volAtas} {b.satuan}</span></div><span className="t-head">{rentangJt(b.volBawah * b.hargaMin, b.volAtas * b.hargaMax)}</span></div>
        ))}
      </div>
      <p className="t-sec m-0">Upah tukang tidak masuk daftar. Dibayar langsung ke tukang. Jumlah barang sudah disesuaikan catatan tukang.</p>
    </Screen>
  );
}
