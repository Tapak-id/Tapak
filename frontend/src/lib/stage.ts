import { api, homeId, type Tahap } from "@/lib/api";

/** Tahap rencana milik rumah yang sedang dibuka; `order` bila diberikan, jika tidak tahap pertama yang belum terverifikasi. */
export async function ambilTahap(order?: number): Promise<Tahap | null> {
  const hid = homeId();
  if (!hid) return null;
  const h = await api.home(hid);
  const list = h.plan?.stages ?? [];
  return (order !== undefined ? list.find((s) => s.order === order) : list.find((s) => s.status !== "terverifikasi")) ?? null;
}

export function posisi(): Promise<{ lat?: number; lng?: number; accuracyM?: number }> {
  return new Promise((res) => {
    if (!("geolocation" in navigator)) return res({});
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy }), () => res({}), { enableHighAccuracy: true, timeout: 10000 });
  });
}
