/** @type {import("next").NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    // Product photos come from StockSnap; seller uploads are served by Cloudinary.
    remotePatterns: [
      { protocol: "https", hostname: "cdn.stocksnap.io" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
    // Optimized versions are cached for 30 days so repeat views never re-download the originals.
    minimumCacheTTL: 2592000,
    // Fewer distinct sizes means each photo is resized once and then served from cache for everyone.
    formats: ["image/webp"],
    deviceSizes: [420, 640, 828, 1080],
    imageSizes: [70, 140, 220, 320],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default nextConfig;
