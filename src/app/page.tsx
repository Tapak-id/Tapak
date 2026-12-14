import { Home, FileCheck2, Layers, ShieldCheck, WifiOff, MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ButtonLink, Card, Stat } from "@/components/ui";

const steps = [
  ["1", "Nilai", "Enam foto terpandu membentuk catatan awal rumah."],
  ["2", "Rencanakan", "Biaya dihitung per tahap, dari yang paling mendesak."],
  ["3", "Danai", "Mitra pendanaan membiayai satu tahap dalam satu waktu."],
  ["4", "Perbaiki", "Foto bukti diverifikasi lokasi dalam radius 50 m."],
  ["5", "Rawat", "Riwayat renovasi tersimpan dan bisa dipakai ulang."],
];

const features = [
  { icon: Layers, title: "Perbaikan bertahap", text: "Atap dulu. Biaya awal Rp6,30 jt, bukan Rp13,49 jt sekaligus." },
  { icon: FileCheck2, title: "Satu catatan, banyak pendana", text: "Tidak perlu mengisi formulir berulang untuk setiap sponsor." },
  { icon: ShieldCheck, title: "Data milik pemilik", text: "Akses pendana berlaku 6 bulan dan bisa dicabut kapan saja." },
  { icon: MapPin, title: "Bukti terverifikasi", text: "Foto selesai dicek lokasi dan waktunya sebelum dana cair." },
  { icon: WifiOff, title: "Tetap jalan tanpa sinyal", text: "Draf tersimpan di HP dan terkirim saat tersambung." },
  { icon: Home, title: "Gratis untuk pemilik rumah", text: "Mitra pendanaan yang membayar layanan." },
];

export default function Landing() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Logo className="text-lg text-ink" />
        <nav className="flex items-center gap-2" aria-label="Masuk ke aplikasi">
          <ButtonLink href="/pendana" variant="ghost">Untuk pendana</ButtonLink>
          <ButtonLink href="/rumah">Mulai</ButtonLink>
        </nav>
      </header>

      <main id="konten">
        <section className="bg-brand-soft">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 lg:grid-cols-2 lg:py-20">
            <div>
              <p className="mb-3 text-sm font-bold uppercase tracking-wider text-clay">Perbaikan rumah bertahap</p>
              <h1 className="text-4xl font-bold leading-tight text-ink sm:text-5xl">Perbaiki rumah selangkah demi selangkah, dengan catatan milik Anda.</h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                TAPAK mengubah foto rumah menjadi rencana perbaikan bertahap dan menghubungkannya dengan mitra pendanaan, dari penilaian sampai selesai.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/rumah">Coba aplikasi pemilik rumah</ButtonLink>
                <ButtonLink href="/pendana" variant="ghost">Lihat dashboard pendana</ButtonLink>
              </div>
            </div>
            <Card className="p-8">
              <div className="grid grid-cols-3 gap-6">
                <Stat value="18,01 jt" label="rumah tangga di hunian tidak layak" />
                <Stat value="−53,3%" label="biaya awal bila mulai dari atap" />
                <Stat value="Rp0" label="biaya untuk pemilik rumah" />
              </div>
              <p className="mt-6 text-xs text-muted">Sumber: BPS 2026; model kasus BR-0412 (simulasi).</p>
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="alur">
          <h2 id="alur" className="mb-8 text-2xl font-bold">Lima langkah, satu catatan</h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map(([n, t, d]) => (
              <li key={n}>
                <Card className="h-full">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-clay text-sm font-bold text-white">{n}</div>
                  <h3 className="font-bold">{t}</h3>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <h2 className="mb-8 text-2xl font-bold">Dibuat agar pendanaan tidak macet</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <Card key={title}>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand"><Icon size={20} aria-hidden /></div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
          <p>TAPAK tidak memegang atau memindahkan dana dan tidak membuat skor kredit. Estimasi biaya berupa rentang AHSP, bukan penawaran tetap. Insinyur sipil memverifikasi keselamatan struktur.</p>
          <p className="mt-2">trytapak.com</p>
        </div>
      </footer>
    </>
  );
}
