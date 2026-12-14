import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

const site = process.env.NEXT_PUBLIC_SITE_URL || "https://trytapak.com";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "TAPAK: perbaikan rumah bertahap", template: "%s | TAPAK" },
  description:
    "TAPAK membantu pemilik rumah memperbaiki hunian tidak layak secara bertahap dan terjangkau, dan menghubungkannya dengan mitra pendanaan dari penilaian sampai selesai.",
  manifest: "/manifest.webmanifest",
  openGraph: { title: "TAPAK", description: "Perbaikan rumah bertahap, dengan catatan yang dimiliki pemilik rumah.", url: site, locale: "id_ID", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0b1f6b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">
          Lewati ke konten
        </a>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
