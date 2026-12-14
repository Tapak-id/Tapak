// Aset sesuai spesifikasi desain (URL asli). Video dan gambar rumput dipakai langsung dari CDN-nya;
// bila gagal dimuat, Grass.tsx memakai rumput gambaran di canvas sebagai cadangan.
const img = (id: string, w: number) =>
  `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F${id}.png&w=${w}&q=88`;

export const ASSET = {
  video: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_012027_448324b2-f1f7-48a8-8981-0699adc017d7.mp4",
  still: img("hf_20261204_011841_525d6bab-30c3-4351-8bc6-64494d1c6e19", 1600),
  cardHill: img("hf_20261204_011352_4b303e86-b02b-4b54-b032-b156a30b93df", 1600),
  cardGrass: img("hf_20261204_011418_dc4d707b-fbde-44d3-8e67-c8d60191cc44", 1800),
  avatars: img("hf_20261202_130651_c9bdb65d-3c1a-46b7-8fca-9306bb4f480f", 600),
};
