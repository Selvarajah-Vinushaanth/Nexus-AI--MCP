/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    outputFileTracingIncludes: {
      '/api/**': ['./src/mcp-server/**/*'],
    },
  },
};

export default nextConfig;
