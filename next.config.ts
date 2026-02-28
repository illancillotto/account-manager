import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disable image optimization, but NO static export since we use Next Server Routes
  images: { unoptimized: true },
};

export default nextConfig;
