import type { NextConfig } from "next";

// Backend (Go) dan AI (Python) adalah service terpisah. Di production keduanya
// berada di belakang reverse proxy yang sama dengan frontend (trytapak.com).
const apiUrl = process.env.API_INTERNAL_URL || "http://localhost:8080";
const aiUrl = process.env.AI_INTERNAL_URL || "http://localhost:8000";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: "/api/v1/ai/:path*", destination: `${aiUrl}/api/v1/:path*` },
      { source: "/api/v1/:path*", destination: `${apiUrl}/api/v1/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
