/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
  // The home page is a static poster page (public/home); the price finder lives at /app.
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/home/index.html" }] };
  },
};
export default nextConfig;
