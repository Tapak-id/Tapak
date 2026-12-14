export const idr = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const idrShort = (n: number) =>
  n >= 1_000_000 ? `Rp${(n / 1_000_000).toFixed(2).replace(".", ",")} jt` : idr(n);
