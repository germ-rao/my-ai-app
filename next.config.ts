import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://118.178.233.79:8080/api/:path*",
      },
    ];
  },
};

export default nextConfig;