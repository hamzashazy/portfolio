import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { inlineCss: true }, // no render-blocking stylesheet request
  images: { formats: ["image/avif", "image/webp"] },
};

export default nextConfig;
