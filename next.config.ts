import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  typedRoutes: true,
  // Load cloudinary with Node's require instead of bundling it. Its lib/v2
  // module copies the main module when first loaded, and in the server
  // bundle it can be loaded before the main module, leaving v2.config
  // undefined (TypeError: d.v2.config is not a function in server actions).
  serverExternalPackages: ['cloudinary'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'flagsapi.com',
        port: '',
        pathname: '/**/flat/64.png',
        search: '',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        search: '',
      },
    ],
  },
};

export default nextConfig;
