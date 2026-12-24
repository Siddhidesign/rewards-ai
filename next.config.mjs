/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  // Product photos are Google Shopping thumbnails, and nothing else is loaded from other sites.
  images: { remotePatterns: [{ protocol: "https", hostname: "*.gstatic.com" }] },
  // The home page is a static poster page (public/home); the price finder lives at /app.
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/home/index.html" }] };
  },
};
export default nextConfig;
