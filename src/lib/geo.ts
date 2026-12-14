// Verifikasi lokasi foto: d + a1 + a2 <= 50 m
// d = jarak antar titik, a1/a2 = akurasi GPS masing-masing foto.
export const MAX_DISTANCE_M = 50;

export type GeoPoint = { lat: number; lng: number; accuracyM: number };

export function haversineM(a: GeoPoint, b: GeoPoint): number {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type LocationCheck = { distanceM: number; budgetM: number; pass: boolean };

export function checkLocation(baseline: GeoPoint, proof: GeoPoint): LocationCheck {
  const distanceM = haversineM(baseline, proof);
  const budgetM = distanceM + baseline.accuracyM + proof.accuracyM;
  return { distanceM, budgetM, pass: budgetM <= MAX_DISTANCE_M };
}
