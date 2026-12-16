export type PhoneNumber = { number: string; whatsapp: boolean };

export type Profile = {
  handle: string;
  fullName: string;
  designation: string;
  headline: string;
  statement: string;
  groupName: string;
  /** Set only when the owner has named a group; groupName falls back to their own name. */
  group?: { logoUrl?: string };
  background: string;
  interests: string[];
  achievements: { value: string; label: string }[];
  photoUrl?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  linkedinUrl?: string;
  extraNumbers?: PhoneNumber[];
  officeAddress?: string;
};

export type DocumentType = "catalogue" | "brochure" | "company_profile" | "certification" | "other";

export type Business = {
  /** Whose theme the page uses. Sample content has none. */
  accountId?: string;
  slug: string;
  companyName: string;
  monogram: string;
  tagline: string;
  description: string;
  about: string;
  industry: string;
  /** The owner's role in this company, and their name to go with it. */
  designation?: string;
  ownerName?: string;
  highlights: string[];
  logoUrl?: string;
  bannerUrl?: string;
  website?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  extraNumbers?: PhoneNumber[];
  address?: string;
  mapsUrl?: string;
  colours: { primary: string; secondary: string };
  links: { platform: string; url: string }[];
  offeringsTitle: string;
  offerings: { name: string; description: string; imageUrl?: string }[];
  gallery: string[];
  team: { number: string; name: string; designation: string; photoUrl?: string }[];
  documents: { name: string; type: DocumentType; url: string }[];
  certifications: string[];
  status: "draft" | "published" | "archived";
  showOnMaster: boolean;
};
