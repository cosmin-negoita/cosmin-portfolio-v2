import type { NextConfig } from "next";

const config: NextConfig = {
  allowedDevOrigins: ["192.168.100.238", "192.168.100.243"],
  devIndicators: false,
  turbopack: { root: process.cwd() },
};

export default config;
