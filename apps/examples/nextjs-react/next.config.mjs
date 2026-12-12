/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export served from the /next path by nginx (Docker) and GitHub Pages.
  output: 'export',
  basePath: '/next',
  images: { unoptimized: true }
};

export default nextConfig;
