import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  turbopack: {
    root: __dirname,
  },
  experimental: {
    // Tailwind output is small and atomic, so shipping it in <style> beats a
    // render-blocking <link> round trip on first paint.
    inlineCss: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "eaerjbwqgzjpfvzsbudt.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    qualities: [70, 85],
  },
};

export default nextConfig;
