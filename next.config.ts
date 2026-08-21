import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // 隐藏左下角的 Next.js Dev Tools
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
      },
    ],
  },
};

export default nextConfig;
