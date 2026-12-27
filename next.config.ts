import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The first address sends people to the app's own one, on the same page. The connector stays: a redirect to another host would drop its key.
  async redirects() {
    return [{ source: "/:path((?!mcp$).*)", has: [{ type: "host", value: "sarvam-ai-hackathon-2026.vercel.app" }], destination: "https://akshara.biditsadhukhan.in/:path", permanent: true }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    }];
  },
};
export default config;
