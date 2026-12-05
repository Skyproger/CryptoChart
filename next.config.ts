import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.CRYPTOCHART_BROWSER_TEST === '1' ? '.next-browser-test' : '.next',
  serverExternalPackages: ['@coinbase/cdp-sdk', '@base-org/account'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'assets.coingecko.com',
      },
      {
        protocol: 'https',
        hostname: 'coin-images.coingecko.com',
      },
    ],
  },
};

export default nextConfig;
