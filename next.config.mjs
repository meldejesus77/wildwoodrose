/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Josefina's games are self-contained HTML pages in public/josefina/<app>/.
    // This gives them clean URLs (wildwoodrose.org/josefina/spelling-bee).
    return [
      { source: '/josefina/spelling-bee', destination: '/josefina/spelling-bee/index.html' },
    ];
  },
};

export default nextConfig;
