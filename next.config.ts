import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        hostname: 'avatar.vercel.sh',
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  transpilePackages: [
    '@ai-sdk/react',
    '@ai-sdk/openai',
    '@ai-sdk/xai',
    'bcrypt-ts',
  ],
  experimental: {
    turbo: {
      rules: {
        // Configure any specific rules for Turbopack here
      },
    },
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  // Force all pages to be server components unless explicitly marked as client
  reactStrictMode: true,
};

export default nextConfig;
