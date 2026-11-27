import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  partialPrefetching: true,
  images: {
    remotePatterns: [new URL("https://www.themealdb.com/images/**")],
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders({ dev: process.env.NODE_ENV === "development" }) },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
