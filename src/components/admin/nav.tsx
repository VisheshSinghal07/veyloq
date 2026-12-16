"use client";

import { Bookmark, Building2, LayoutDashboard, Palette, Share2, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { id: "overview", href: "/admin", label: "Home", short: "Home", Icon: LayoutDashboard },
  { id: "companies", href: "/admin/companies", label: "Companies", short: "Companies", Icon: Building2 },
  { id: "profile", href: "/admin/profile", label: "My profile", short: "Profile", Icon: UserRound },
  { id: "customize", href: "/admin/customize", label: "Customize", short: "Style", Icon: Palette },
  { id: "sharing", href: "/admin/sharing", label: "Sharing", short: "Share", Icon: Share2 },
  { id: "saved", href: "/admin/saved", label: "Contacts", short: "Contacts", Icon: Bookmark },
];

/** A sidebar on wide screens and a bar along the bottom on phones. */
export function AdminNav({ compact = false }: { compact?: boolean }) {
  const path = usePathname();
  return (
    <nav className={compact ? "admin-bar" : "admin-links"} aria-label="Dashboard">
      {items.map(({ id, href, label, short, Icon }) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={id} href={href} data-tour={id} aria-current={active ? "page" : undefined}>
            <Icon size={18} aria-hidden />
            {compact ? short : label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Reminds someone who signed in on the way to saving a page. */
export function PendingSave() {
  return usePathname() === "/admin/saved" ? null : (
    <Link href="/admin/saved" className="panel p-4 text-sm font-semibold text-champagne">A page is waiting to be saved. Open Contacts →</Link>
  );
}
