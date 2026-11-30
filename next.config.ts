import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["ffmpeg-static", "yt-dlp-wrap"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
