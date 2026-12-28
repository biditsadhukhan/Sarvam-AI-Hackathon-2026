import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The first address sends people to the app's own one, on the same page. The connector stays: a redirect to another host would drop its key.
  async redirects() {
    // The lessons used to be on the first page, as in /?to=patient&lesson=bp, and such links have been shared.
    const old = { patient: "/clinic", customer: "/insurance", grandmother: "/grandmother", child: "/child", news: "/own-words/news", me: "/own-words" };
    const query = (key: string, value: string) => ({ type: "query" as const, key, value });
    return [{ source: "/:path((?!mcp$).*)", has: [{ type: "host", value: "sarvam-ai-hackathon-2026.vercel.app" }], destination: "https://akshara.biditsadhukhan.in/:path", permanent: true },
      ...Object.entries(old).flatMap(([who, to]) => [{ source: "/", has: [query("to", who), query("lesson", "(?<lesson>[a-z]+)")], destination: `${to}/:lesson`, permanent: false },
        { source: "/", has: [query("to", who)], destination: to, permanent: false }])];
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
