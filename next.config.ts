import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  turbopack: {
    root: __dirname,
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
