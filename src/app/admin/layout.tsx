import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false },
  // Lets an owner add the dashboard to their home screen. Public pages are left alone.
  manifest: "/dashboard.webmanifest",
  appleWebApp: { capable: true, title: "VEYLOQ", statusBarStyle: "black" },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return children;
}
