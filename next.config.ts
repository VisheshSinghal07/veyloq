import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : undefined;
const isLocalSupabase = supabase?.hostname === "127.0.0.1" || supabase?.hostname === "localhost";

const nextConfig: NextConfig = {
  images: {
    // Uploaded logos and photos live in Supabase Storage.
    remotePatterns: supabase ? [new URL("/storage/v1/object/public/brand-assets/**", supabase)] : [],
    // Next.js blocks private addresses by default. Allow it only for a local database.
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  // Keeps Next.js from treating a parent folder as the project root.
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  // The dev badge sits on top of the phone navigation bar.
  devIndicators: false,
  async redirects() {
    // A short address for the public demo.
    return [{ source: "/demo", destination: "/u/1111111111", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
