// Turns database rows into the shapes the pages use.
import { SUPABASE_URL } from "./env";
import type { Business, DocumentType, PhoneNumber, Profile } from "./types";

export const assetUrl = (path: string | null) =>
  path ? `${SUPABASE_URL}/storage/v1/object/public/brand-assets/${path}` : undefined;

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((word) => word[0]).join("").slice(0, 2).toUpperCase();

export type ProfileRow = {
  id: string; account_id: string; handle: string; full_name: string; designation: string | null;
  headline: string | null; statement: string | null; group_name: string | null; background: string | null;
  interests: string[]; achievements: { value: string; label: string }[]; photo_path: string | null;
  phone: string | null; whatsapp: string | null; email: string | null; linkedin_url: string | null;
  office_address: string | null; status: Business["status"]; extra_numbers?: PhoneNumber[]; group_logo_path?: string | null;
};

export type DocumentRow = {
  id: string; business_id: string; document_name: string; document_type: DocumentType;
  file_path: string; file_size: number | null; is_public: boolean; sort_order: number;
};

export type BusinessRow = {
  id: string; account_id: string; slug: string; company_name: string; monogram: string | null;
  tagline: string | null; description: string | null; about: string | null; industry: string | null;
  designation: string | null; owner_name?: string | null;
  highlights: string[]; offerings_title: string | null; certifications: string[];
  logo_path: string | null; banner_path: string | null; website: string | null; email: string | null;
  phone: string | null; whatsapp: string | null; address: string | null; maps_url: string | null;
  brand_primary_colour: string; brand_secondary_colour: string; status: Business["status"];
  show_on_master_profile: boolean; sort_order: number; extra_numbers?: PhoneNumber[];
  business_links: { platform: string; url: string; sort_order: number }[];
  business_offerings: { name: string; description: string | null; sort_order: number; image_path: string | null }[];
  gallery?: { path: string }[];
  team_members?: { id?: string; number: string; name: string; designation: string | null; photo_path: string | null; published: boolean; show_on_company: boolean }[];
  business_documents: DocumentRow[];
};

export const BUSINESS_SELECT = "*, business_links(*), business_offerings(*), business_documents(*), team_members(*)";

const bySort = <T extends { sort_order: number }>(list: T[]) => [...list].sort((a, b) => a.sort_order - b.sort_order);
const opt = (value: string | null) => value || undefined;

export function toProfile(row: ProfileRow): Profile {
  return {
    handle: row.handle,
    fullName: row.full_name,
    designation: row.designation ?? "",
    headline: row.headline ?? "",
    statement: row.statement ?? "",
    groupName: row.group_name ?? row.full_name,
    group: row.group_name ? { logoUrl: assetUrl(row.group_logo_path ?? null) } : undefined,
    background: row.background ?? "",
    interests: row.interests,
    achievements: row.achievements,
    photoUrl: assetUrl(row.photo_path),
    phone: opt(row.phone),
    whatsapp: opt(row.whatsapp),
    email: opt(row.email),
    linkedinUrl: opt(row.linkedin_url),
    extraNumbers: row.extra_numbers ?? [],
    officeAddress: opt(row.office_address),
  };
}

/** `publicDocumentsOnly` mirrors what a visitor sees, even when a member is previewing. */
export function toBusiness(row: BusinessRow, publicDocumentsOnly = true): Business {
  return {
    accountId: row.account_id,
    slug: row.slug,
    companyName: row.company_name,
    monogram: row.monogram || initials(row.company_name),
    tagline: row.tagline ?? "",
    description: row.description ?? "",
    about: row.about ?? "",
    industry: row.industry ?? "",
    designation: opt(row.designation),
    ownerName: row.owner_name || undefined,
    highlights: row.highlights,
    logoUrl: assetUrl(row.logo_path),
    bannerUrl: assetUrl(row.banner_path),
    website: opt(row.website),
    email: opt(row.email),
    phone: opt(row.phone),
    whatsapp: opt(row.whatsapp),
    extraNumbers: row.extra_numbers ?? [],
    address: opt(row.address),
    mapsUrl: opt(row.maps_url),
    colours: { primary: row.brand_primary_colour, secondary: row.brand_secondary_colour },
    links: bySort(row.business_links).map(({ platform, url }) => ({ platform, url })),
    offeringsTitle: row.offerings_title || "Products and services",
    offerings: bySort(row.business_offerings).map((o) => ({ name: o.name, description: o.description ?? "", imageUrl: assetUrl(o.image_path) })),
    gallery: (row.gallery ?? []).map((g) => assetUrl(g.path)!),
    team: (row.team_members ?? []).filter((t) => t.published && t.show_on_company)
      .map((t) => ({ number: t.number, name: t.name, designation: t.designation ?? "", photoUrl: assetUrl(t.photo_path) })),
    documents: bySort(row.business_documents)
      .filter((d) => d.is_public || !publicDocumentsOnly)
      .map((d) => ({ name: d.document_name, type: d.document_type, url: `/files/${d.id}` })),
    certifications: row.certifications,
    status: row.status,
    showOnMaster: row.show_on_master_profile,
  };
}
