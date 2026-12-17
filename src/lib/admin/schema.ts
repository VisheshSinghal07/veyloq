import { z } from "zod";

// The browser refuses code built from text (see the policy in next.config), so zod is told not to try.
z.config({ jitless: true });

export const PLATFORMS = ["LinkedIn", "Instagram", "Facebook", "YouTube", "X"] as const;
export const DOCUMENT_TYPES = ["catalogue", "brochure", "company_profile", "certification", "other"] as const;
const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const optional = (max: number) => text(max).transform((v) => v || null);

// People type "company.com", so add the scheme and always use https.
const webAddress = z
  .string().trim()
  .transform((v) => (v ? `https://${v.replace(/^https?:\/\//i, "")}` : null))
  .refine((v) => v === null || (URL.canParse(v) && new URL(v).hostname.includes(".")), "Enter a web address such as company.com");

const phone = z
  .string().trim()
  .refine((v) => !v || (/^\+[\d\s()-]+$/.test(v) && v.replace(/\D/g, "").length >= 8 && v.replace(/\D/g, "").length <= 15),
    "Start with + and the country code, for example +91 98765 43210")
  .transform((v) => v || null);

const email = z
  .string().trim()
  .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address")
  .transform((v) => v || null);

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour");

const lines = (max: number) =>
  z.string().max(4000).transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, max));

export const theme = z.object({
  background: colour,
  accent: colour,
  font: z.enum(["veyloq", "classic", "modern", "editorial"]),
  corners: z.enum(["sharp", "soft", "round"]),
  buttons: z.enum(["solid", "outline", "glow"]),
  backdrop: z.enum(["glow", "plain", "grid"]),
  motion: z.enum(["none", "subtle", "lively"]),
});

export const newCompany = z.object({
  company_name: text(80).min(1, "Enter the company name"),
});

export const company = newCompany.extend({
  monogram: optional(3),
  tagline: optional(120),
  description: optional(240),
  about: optional(3000),
  industry: optional(60),
  designation: optional(120),
  highlights: lines(8),
  certifications: lines(12),
  offerings_title: optional(60),
  website: webAddress,
  email,
  phone,
  whatsapp: phone,
  address: optional(300),
  maps_url: webAddress,
  brand_primary_colour: colour,
  brand_secondary_colour: colour,
  sort_order: z.coerce.number().int().min(0).max(999),
});

export const extraNumbers = z
  .array(z.object({ number: phone.pipe(z.string()), whatsapp: z.boolean() }))
  .max(5);

export const offerings = z.array(z.object({ name: text(80).min(1), description: text(300), image_path: text(300).default("") })).max(24);
export const links = z.array(z.object({ platform: z.enum(PLATFORMS), url: webAddress }));

export const credentials = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(10, "Use at least 10 characters").max(72),
});

export const newAccount = z.object({ full_name: text(80).min(1, "Enter your name") });

export const profile = z.object({
  full_name: text(80).min(1, "Enter your name"),
  designation: optional(120),
  headline: optional(120),
  statement: optional(300),
  group_name: optional(80),
  background: optional(2000),
  interests: lines(12),
  phone,
  whatsapp: phone,
  email,
  linkedin_url: webAddress,
  office_address: optional(300),
});

export const achievements = z.array(z.object({ value: text(12).min(1), label: text(40).min(1) })).max(3);

export const document = z.object({
  name: text(100).min(1, "Give the document a name"),
  type: z.enum(DOCUMENT_TYPES),
  path: z.string().max(300),
  size: z.number().int().nonnegative(),
});

export type FormState = { ok: boolean; message: string };

/** One readable sentence per problem, labelled with the field. */
export const problems = (error: z.ZodError) =>
  error.issues.map((i) => `${String(i.path[0] ?? "Field").replace(/_/g, " ")}: ${i.message}`).join(". ");

export const member = z.object({
  name: text(80).min(1, "Enter their name"),
  designation: optional(120),
  phone,
  whatsapp: phone,
  email,
  linkedin_url: webAddress,
});
