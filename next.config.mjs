/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    outputFileTracingIncludes: {
      '/api/**': ['./src/mcp-server/**/*', './node_modules/tsx/**/*', './node_modules/esbuild/**/*'],
    },
  },
};

export default nextConfig;
