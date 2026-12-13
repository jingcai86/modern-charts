/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export served from the /next path by nginx (Docker) and GitHub Pages.
  // GitHub Pages project sites mount under /<repo>/next, so the mount prefix is
  // overridable at build time (deploy-pages.yml sets MC_DEPLOY_BASE_PATH).
  output: 'export',
  basePath: process.env.MC_DEPLOY_BASE_PATH || '/next',
  images: { unoptimized: true }
};

export default nextConfig;
