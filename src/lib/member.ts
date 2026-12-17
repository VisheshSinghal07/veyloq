// A team member's card, as visitors see it.
import "server-only";
import { cache } from "react";
import { demoMember, isDemo } from "./demo";
import { HAS_SUPABASE } from "./env";
import { assetUrl, initials } from "./mapping";
import { publicClient } from "./supabase/public";

type MemberRow = {
  account_id: string; number: string; name: string; designation: string | null; phone: string | null;
  whatsapp: string | null; email: string | null; linkedin_url: string | null; photo_path: string | null;
  company: {
    slug: string; company_name: string; monogram: string | null; tagline: string | null; logo_path: string | null;
    website: string | null; address: string | null; maps_url: string | null;
    brand_primary_colour: string; brand_secondary_colour: string;
  };
};

export const getMember = cache(async (number: string) => {
  if (isDemo(number)) return demoMember(number);
  if (!HAS_SUPABASE) return undefined;
  const { data, error } = await publicClient().rpc("public_member", { target_number: number }, { get: true });
  if (error) throw new Error(`Could not load the page: ${error.message}`);
  const row = data as MemberRow | null;
  if (!row?.number) return undefined;
  const c = row.company;
  return {
    accountId: row.account_id,
    number: row.number,
    name: row.name,
    monogram: initials(row.name),
    designation: row.designation ?? "",
    phone: row.phone || undefined,
    whatsapp: row.whatsapp || undefined,
    email: row.email || undefined,
    linkedinUrl: row.linkedin_url || undefined,
    photoUrl: assetUrl(row.photo_path),
    company: {
      slug: c.slug,
      name: c.company_name,
      monogram: c.monogram || initials(c.company_name),
      logoUrl: assetUrl(c.logo_path),
      website: c.website || undefined,
      address: c.address || undefined,
      mapsUrl: c.maps_url || undefined,
      colours: { primary: c.brand_primary_colour, secondary: c.brand_secondary_colour },
    },
  };
});

export type Member = NonNullable<Awaited<ReturnType<typeof getMember>>>;
