/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    // the project's first URL: keep it working, but send people to the name
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "baithak-five-tau.vercel.app" }],
        destination: "https://cove-meet.vercel.app/:path*",
        permanent: true,
      },
    ];
  },
};
export default nextConfig;
