import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  /**
   * Allow HMR / dev assets when you open the admin from a LAN URL (e.g. http://192.168.x.x:3001).
   * Without this, Next blocks /_next/webpack-hmr cross-origin and hot reload breaks.
   * Add your IP or hostname here if it differs; restart `npm run dev` after changes.
   */
  allowedDevOrigins: ["192.168.116.198"],
};

export default nextConfig;
