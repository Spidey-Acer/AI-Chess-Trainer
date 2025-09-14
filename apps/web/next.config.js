/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  transpilePackages: [
    "@chessmind/ui",
    "@chessmind/database",
    "@chessmind/chess-engine",
    "@chessmind/ai-coach",
    "@chessmind/auth"
  ],
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client"],
  },
  images: {
    domains: ["images.clerk.dev", "www.gravatar.com"],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig;