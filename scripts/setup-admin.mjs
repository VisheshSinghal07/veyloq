// Creates the first administrator, their account and profile.
//
//   node --env-file=.env.local scripts/setup-admin.mjs            empty profile
//   node --env-file=.env.local scripts/setup-admin.mjs --sample   with the fictional sample companies
//
// Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL and ADMIN_PASSWORD.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!url || !key || !email || !password) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL and ADMIN_PASSWORD.");
  process.exit(1);
}
if (password.length < 12) {
  console.error("ADMIN_PASSWORD needs at least 12 characters.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const must = async (request) => {
  const { data, error } = await request;
  if (error) throw new Error(error.message);
  return data;
};

const existing = await must(db.from("accounts").select("id").limit(1));
if (existing.length) {
  console.log("An account already exists. Nothing changed.");
  process.exit(0);
}

const { user } = await must(db.auth.admin.createUser({ email, password, email_confirm: true }));
const account = await must(db.from("accounts").insert({ name: "Main account" }).select("id").single());
await must(db.from("account_members").insert({ account_id: account.id, user_id: user.id, role: "owner" }));

if (!process.argv.includes("--sample")) {
  await must(db.from("profiles").insert({ account_id: account.id, full_name: "Your name" }));
  console.log("Administrator created. Sign in at /admin and fill in your profile.");
  process.exit(0);
}

const { profile, businesses } = await import("../src/lib/sample-content.ts");
await must(db.from("profiles").insert({
  account_id: account.id, handle: profile.handle, full_name: profile.fullName, designation: profile.designation,
  headline: profile.headline, statement: profile.statement, group_name: profile.groupName, background: profile.background,
  interests: profile.interests, achievements: profile.achievements, phone: profile.phone, whatsapp: profile.whatsapp,
  email: profile.email, linkedin_url: profile.linkedinUrl, office_address: profile.officeAddress, status: "published",
}));

for (const [order, b] of businesses.entries()) {
  const { id } = await must(db.from("businesses").insert({
    account_id: account.id, slug: b.slug, company_name: b.companyName, monogram: b.monogram, tagline: b.tagline,
    description: b.description, about: b.about, industry: b.industry, highlights: b.highlights,
    offerings_title: b.offeringsTitle, certifications: b.certifications, website: b.website, email: b.email,
    phone: b.phone, whatsapp: b.whatsapp, address: b.address, maps_url: b.mapsUrl,
    brand_primary_colour: b.colours.primary, brand_secondary_colour: b.colours.secondary,
    status: b.status, show_on_master_profile: b.showOnMaster, sort_order: (order + 1) * 10,
  }).select("id").single());
  await must(db.from("business_links").insert(b.links.map((l, i) => ({ ...l, business_id: id, sort_order: i }))));
  await must(db.from("business_offerings").insert(b.offerings.map((o, i) => ({ ...o, business_id: id, sort_order: i }))));
  for (const [i, d] of b.documents.entries()) {
    const file = readFileSync(`public${d.url}`);
    const path = `${account.id}/${id}/${d.url.split("/").pop()}`;
    await must(db.storage.from("documents").upload(path, file, { contentType: "application/pdf" }));
    await must(db.from("business_documents").insert({
      business_id: id, document_name: d.name, document_type: d.type, file_path: path, file_size: file.length, is_public: true, sort_order: i,
    }));
  }
}
console.log(`Administrator created with ${businesses.length} sample companies.`);
