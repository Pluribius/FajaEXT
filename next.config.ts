import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Add this to fix the turbopack warning
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;