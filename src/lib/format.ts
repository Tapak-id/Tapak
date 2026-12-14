export const idr = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const idrShort = (n: number) =>
  n >= 1_000_000 ? `Rp${(n / 1_000_000).toFixed(2).replace(".", ",")} jt` : idr(n);

// "Rp 5,2–6,6 jt"; di bawah 1 juta memakai "rb" supaya tidak dibulatkan kasar.
export const rentangJt = (a: number, b: number) => {
  if (b < 1_000_000) return `Rp ${Math.round(a / 1000)}–${Math.round(b / 1000)} rb`;
  const f = (n: number) => (n / 1_000_000).toFixed(1).replace(".", ",").replace(/,0$/, "");
  return `Rp ${f(a)}–${f(b)} jt`;
};
export const jt = (n: number) => `Rp ${(n / 1_000_000).toFixed(1).replace(".", ",").replace(/,0$/, "")} jt`;
