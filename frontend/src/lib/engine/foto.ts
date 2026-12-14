// Pemeriksaan kualitas foto di perangkat, sebelum dikirim.
export const AMBANG_TERANG = 60; // dari 255

export function rataTerang(rgba: Uint8ClampedArray | number[]) {
  let sum = 0; let n = 0;
  for (let i = 0; i + 2 < rgba.length; i += 4) { sum += 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]; n++; }
  return n ? sum / n : 0;
}

export function cekKualitas(rataTerangan: number) {
  return rataTerangan >= AMBANG_TERANG
    ? { lolos: true as const }
    : { lolos: false as const, pesan: "Foto terlalu gelap. Nyalakan lampu atau senter, lalu foto ulang." };
}
