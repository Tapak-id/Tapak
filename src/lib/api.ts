import { house, households, programs } from "./mock";
import type { House, Household, Program } from "./types";

// Selama backend Go belum siap, NEXT_PUBLIC_USE_MOCK=true memakai data contoh.
// Saat backend siap, ubah ke false dan lengkapi endpoint di bawah.
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

async function get<T>(path: string, fallback: T): Promise<T> {
  if (USE_MOCK) return fallback;
  const res = await fetch(`/api/v1${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Gagal memuat ${path}: ${res.status}`);
  return (await res.json()) as T;
}

export const api = {
  getHouse: (id: string) => get<House>(`/houses/${id}`, house),
  listHouseholds: () => get<Household[]>("/households", households),
  listPrograms: () => get<Program[]>("/programs", programs),
};
