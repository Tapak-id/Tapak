import type { Engine } from "./engine";

export const STEPS = [
  ["AI membaca fotomu", "Garis putus-putus menandai bagian rumah yang perlu dicek."],
  ["Kamu yang memutuskan", "Setiap temuan dikonfirmasi pemilik rumah, bukan diputuskan mesin."],
  ["Rencana bertahap", "Keselamatan dulu. Biaya per tahap, sesuai uang yang ada."],
  ["Lembaga yang cocok", "Dicocokkan dengan program pendanaan dan tabunganmu."],
  ["Ajukan dengan aman", "Pilih apa yang dibagikan. Nomor HP dan alamat tetap tertutup."],
  ["Keputusan pendanaan", "Dana cair per tahap, setelah tahap sebelumnya disetujui."],
] as const;

// Satu fungsi berurutan. Abort melempar AbortTour dari sleep/tween, jadi berhenti seketika.
export async function runTour(e: Engine, signal: AbortSignal, step: (i: number) => void) {
  const { camera, pointAt, click, waitFor, reveal, place, pad, sleep } = e;
  // Di frame potret, layar HP sudah memenuhi frame: zoom lebih lembut.
  const zoom = (box: ReturnType<typeof place> | null, s = 1.7) => camera.zoomTo(box, e.portrait() ? 1 + (s - 1) * 0.4 : s, 900, signal);
  const focus = async (el: HTMLElement, s: number) => { await reveal(el, signal); await zoom(pad(place(el), 12), s); };
  const tap = async (sel: string, s: number) => {
    const el = await waitFor(sel, signal);
    await focus(el, s);
    await pointAt(el, 800, signal);
    await sleep(450, signal);
    await click(el, signal);
  };
  const out = () => zoom(null);

  await sleep(900, signal);

  step(0);
  const list = await waitFor('[data-tour="temuan"]', signal);
  await focus(list, 1.35);
  await sleep(1500, signal);

  step(1);
  await tap('[data-tour="ya"]', 2);
  await sleep(800, signal);
  await tap('[data-tour="ya"]', 2);
  await sleep(700, signal);
  await out();
  await sleep(300, signal);

  const simpan = await waitFor('[data-tour="simpan"]', signal);
  await reveal(simpan, signal);
  await pointAt(simpan, 800, signal);
  await sleep(400, signal);
  step(2);
  await click(simpan, signal);

  const t1 = await waitFor('[data-tour="tahap-1"]', signal);
  await sleep(500, signal);
  await focus(t1, 1.6);
  await sleep(1100, signal);
  await focus(await waitFor('[data-tour="total"]', signal), 1.8);
  await sleep(1000, signal);
  await out();
  const lanjut = await waitFor('[data-tour="lanjut"]', signal);
  await reveal(lanjut, signal);
  await pointAt(lanjut, 800, signal);
  await sleep(400, signal);
  step(3);
  await click(lanjut, signal);

  await focus(await waitFor('[data-tour="info"]', signal), 1.7);
  await sleep(1500, signal);
  await out();
  const ajukan = await waitFor('[data-tour="ajukan"]', signal);
  await pointAt(ajukan, 800, signal);
  await sleep(400, signal);
  step(4);
  await click(ajukan, signal);

  await focus(await waitFor('[data-tour="dibagi"]', signal), 1.5);
  await sleep(1300, signal);
  await out();
  const izin = await waitFor('[data-tour="izinkan"]', signal);
  await reveal(izin, signal);
  await pointAt(izin, 800, signal);
  await sleep(450, signal);
  await click(izin, signal);

  await focus(await waitFor('[data-tour="status"]', signal), 1.6);
  await sleep(1100, signal);
  await out();
  const lihat = await waitFor('[data-tour="lihat-keputusan"]', signal);
  await reveal(lihat, signal);
  await pointAt(lihat, 800, signal);
  await sleep(400, signal);
  step(5);
  await click(lihat, signal);

  await focus(await waitFor('[data-tour="didanai"]', signal), 1.6);
  e.cursor.show(false);
  await sleep(5000, signal);
}

export const STEPS_LEMBAGA = [
  ["Berkas masuk", "Pengajuan dari pemilik rumah tampil rapi, lengkap dengan statusnya."],
  ["Cek kelengkapan", "Hanya data yang diizinkan pemilik yang terlihat. Alamat dan nomor HP tetap tertutup."],
  ["Tetapkan pendanaan", "Lembaga menentukan nominal tiap tahap sesuai plafon program."],
  ["Keputusan tersimpan", "Pemilik rumah langsung diberi tahu. Dana cair per tahap."],
] as const;

export async function runTourLembaga(e: Engine, signal: AbortSignal, step: (i: number) => void) {
  const { camera, pointAt, click, waitFor, reveal, place, pad, sleep } = e;
  const zoom = (box: ReturnType<typeof place> | null, s = 1.7) => camera.zoomTo(box, s, 900, signal);
  const focus = async (el: HTMLElement, s: number) => { await reveal(el, signal); await zoom(pad(place(el), 14), s); };
  const out = () => zoom(null);

  await sleep(900, signal);
  step(0);
  await focus(await waitFor('[data-tour="baris"]', signal), 1.7);
  await sleep(1600, signal);
  await out();

  step(1);
  await focus(await waitFor('[data-tour="berkas"]', signal), 1.6);
  await sleep(1800, signal);
  await out();

  const lanjut = await waitFor('[data-tour="lanjut-dana"]', signal);
  await focus(lanjut, 1.9);
  await pointAt(lanjut, 800, signal);
  await sleep(450, signal);
  step(2);
  await click(lanjut, signal);
  await out();

  await focus(await waitFor('[data-tour="tabel-dana"]', signal), 1.5);
  await sleep(1600, signal);
  await out();
  const simpan = await waitFor('[data-tour="simpan-keputusan"]', signal);
  await focus(simpan, 2);
  await pointAt(simpan, 800, signal);
  await sleep(450, signal);
  step(3);
  await click(simpan, signal);

  await waitFor('[data-tour="tersimpan"]', signal);
  await out();
  e.cursor.show(false);
  await sleep(5000, signal);
}
