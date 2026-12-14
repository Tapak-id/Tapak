import type { Metadata } from "next";
import Landing from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "Tapak: perbaiki rumah selangkah demi selangkah",
  description: "Platform perbaikan rumah bertahap yang menghubungkan pemilik rumah dengan lembaga pendana, dari penilaian sampai selesai.",
};

export default function Page() {
  return <Landing />;
}
