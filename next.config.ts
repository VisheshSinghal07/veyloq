import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : undefined;
const isLocalSupabase = supabase?.hostname === "127.0.0.1" || supabase?.hostname === "localhost";

const dev = process.env.NODE_ENV === "development";
const database = supabase?.origin ?? "";

// What a page may load and talk to. Next.js writes inline scripts into cached pages, so those
// have to stay allowed; scripts and requests to any other site are refused.
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`, // wasm: the card reader
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${database}`,
  `media-src 'self' blob: ${database}`,
  "font-src 'self' data:",
  `connect-src 'self' data: blob: ${database}${dev ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "object-src 'self'",
  "base-uri 'self'",
  `form-action 'self' ${database} https://accounts.google.com`, // Google sign-in
  "frame-ancestors 'none'",
  ...(supabase?.protocol === "https:" && !dev ? ["upgrade-insecure-requests"] : []),
].join("; ");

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
        source: "/downloads/veyloq.apk",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: 'attachment; filename="veyloq.apk"' },
        ],
      },
      // Whether these pages redirect depends on who is signed in, so they must never be reused.
      ...["/admin/login", "/register", "/forgot", "/reset"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "no-store" }] })),
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: policy },
          // The camera is for scanning cards. Nothing here needs the microphone or location.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
