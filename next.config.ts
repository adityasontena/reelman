import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['three'],
  agentRules: false,
  async redirects() {
    return [{
      source: '/',
      has: [{ type: 'query', key: 'studio', value: 'omnitrix' }],
      destination: '/ben-10',
      permanent: false,
    }];
  },
};

export default nextConfig;
