// Checks Row Level Security and storage rules against a LOCAL Supabase with sample data.
//   node --env-file=.env.local scripts/test-access.mjs
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const env = process.env;
const url = env.NEXT_PUBLIC_SUPABASE_URL;
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  console.error("Refusing to run: this test writes data and is for a local database only.");
  process.exit(1);
}
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const make = (key) => createClient(url, key, options);
const service = make(env.SUPABASE_SERVICE_ROLE_KEY);
const anon = make(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const signIn = async (email, password) => {
  const client = make(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
};

let failed = 0;
let newcomerId, newAccountId;
const check = (label, ok) => {
  if (!ok) failed++;
  console.log(ok ? "ok  " : "FAIL", label);
};
const blocked = ({ data, error }) => !!error || !data || data.length === 0;
const pdf = new Blob(["%PDF-1.4 test"], { type: "application/pdf" });

const owner = await signIn(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
const { data: account } = await service.from("accounts").select("id").limit(1).single();

// A second account and an editor in the first one, removed at the end.
const password = randomUUID();
const otherUser = (await service.auth.admin.createUser({ email: `other-${Date.now()}@example.com`, password, email_confirm: true })).data.user;
const editorUser = (await service.auth.admin.createUser({ email: `editor-${Date.now()}@example.com`, password, email_confirm: true })).data.user;
const otherAccount = (await service.from("accounts").insert({ name: "Test other" }).select("id").single()).data;
await service.from("account_members").insert([
  { account_id: otherAccount.id, user_id: otherUser.id, role: "owner" },
  { account_id: account.id, user_id: editorUser.id, role: "editor" },
]);
const other = await signIn(otherUser.email, password);
const editor = await signIn(editorUser.email, password);

const draft = (await owner.from("businesses").insert({ account_id: account.id, company_name: "Access test" }).select("id, slug").single()).data;
const path = `${account.id}/${draft.id}/secret.pdf`;
try {
  check("owner can upload a document", !(await owner.storage.from("documents").upload(path, pdf)).error);
  const doc = (await owner.from("business_documents").insert({ business_id: draft.id, document_name: "Secret", file_path: path, is_public: true }).select("id").single()).data;
  check("owner can add the document row", !!doc);

  check("visitor cannot see a draft company", blocked(await anon.from("businesses").select("id").eq("id", draft.id)));
  check("visitor cannot see a draft's document", blocked(await anon.from("business_documents").select("id").eq("id", doc.id)));
  check("visitor cannot open a draft's file", !!(await anon.storage.from("documents").createSignedUrl(path, 60)).error);
  check("visitor cannot write companies", blocked(await anon.from("businesses").update({ company_name: "x" }).neq("company_name", "").select()));
  check("visitor cannot read members", blocked(await anon.from("account_members").select("user_id")));
  check("visitor cannot upload", !!(await anon.storage.from("documents").upload(`${account.id}/x.pdf`, pdf)).error);
  check("visitor cannot create an account without signing in", !!(await anon.rpc("create_my_account", { display_name: "x" })).error);

  check("other account cannot see the draft", blocked(await other.from("businesses").select("id").eq("id", draft.id)));
  check("other account cannot edit a company", blocked(await other.from("businesses").update({ company_name: "x" }).eq("account_id", account.id).select()));
  check("other account cannot upload into our folder", !!(await other.storage.from("documents").upload(`${account.id}/y.pdf`, pdf)).error);
  check("other account cannot open our file", !!(await other.storage.from("documents").createSignedUrl(path, 60)).error);
  const otherBusiness = (await other.from("businesses").insert({ account_id: otherAccount.id, company_name: "Other", status: "published" }).select("id").single()).data;
  check("other account cannot point a document at our file",
    !!(await other.from("business_documents").insert({ business_id: otherBusiness.id, document_name: "Stolen", file_path: path, is_public: true })).error);

  check("editor can edit", !blocked(await editor.from("businesses").update({ tagline: "edited" }).eq("id", draft.id).select()));
  check("editor cannot delete a company", blocked(await editor.from("businesses").delete().eq("id", draft.id).select()));

  await owner.from("businesses").update({ status: "published" }).eq("id", draft.id);
  const visit = async () => (await anon.rpc("public_company", { target_slug: draft.slug }, { get: true })).data;
  check("a new company gets a 10-digit number", /^[0-9]{10}$/.test(draft.slug));
  check("visitor with the number sees it once published", (await visit())?.id === draft.id);
  check("owner's name is not sent without a designation", !(await visit()).owner_name);
  await owner.from("businesses").update({ designation: "Director" }).eq("id", draft.id);
  const named = await visit();
  check("a designation is shown with the owner's name", named.designation === "Director" && !!named.owner_name);
  check("visitor with a wrong number sees nothing", !(await anon.rpc("public_company", { target_slug: "1000000000" })).data?.id);
  for (const table of ["profiles", "businesses", "business_links", "business_documents", "business_offerings", "site_themes"]) {
    check(`visitor cannot list ${table}`, blocked(await anon.from(table).select("*")));
    check(`a signed-in stranger sees none of our ${table}`, blocked(table.startsWith("business_")
      ? await other.from(table).select("*").eq("business_id", draft.id)
      : await other.from(table).select("*").eq("account_id", account.id)));
  }
  check("visitor cannot list files", blocked(await anon.storage.from("documents").list(`${account.id}/${draft.id}`)));
  check("visitor can find a published document by its id", !blocked(await anon.rpc("public_document", { target: doc.id })));
  check("a name cannot be used as an address", !!(await owner.from("businesses").update({ slug: "access-test" }).eq("id", draft.id)).error);
  check("a link number can never be changed", !!(await owner.from("businesses").update({ slug: "2345678901" }).eq("id", draft.id)).error);
  check("visitor can open its file once published", !(await anon.storage.from("documents").createSignedUrl(path, 60)).error);
  await owner.from("business_documents").update({ is_public: false }).eq("id", doc.id);
  check("visitor cannot find a hidden document", blocked(await anon.rpc("public_document", { target: doc.id })));
  check("visitor cannot open a hidden file", !!(await anon.storage.from("documents").createSignedUrl(path, 60)).error);
  check("image bucket rejects SVG", !!(await owner.storage.from("brand-assets").upload(`${account.id}/x.svg`, new Blob(["<svg/>"], { type: "image/svg+xml" }))).error);
  // Themes.
  const look = { account_id: account.id, background: "#050505", accent: "#d4af37", font: "veyloq", corners: "sharp" };
  check("owner can save a theme", !(await owner.from("site_themes").upsert(look)).error);
  check("visitor can read a published page's theme", !!(await anon.rpc("public_theme", { target_account: account.id })).data?.accent);
  check("visitor cannot change a theme", blocked(await anon.from("site_themes").update({ accent: "#ffffff" }).eq("account_id", account.id).select()));
  check("other account cannot change our theme", blocked(await other.from("site_themes").update({ accent: "#ffffff" }).eq("account_id", account.id).select()));
  check("a theme cannot carry page code", !!(await owner.from("site_themes").upsert({ ...look, accent: "red;}</style>" })).error);
  await other.from("site_themes").upsert({ ...look, account_id: otherAccount.id });
  await other.from("businesses").update({ status: "draft" }).eq("account_id", otherAccount.id);
  check("visitor cannot read an unpublished account's theme", !(await anon.rpc("public_theme", { target_account: otherAccount.id })).data?.accent);
  // Saved pages.
  check("a person can save a page", !(await other.from("saved_pages").insert({ number: draft.slug, kind: "company" })).error);
  check("they see their own saved pages", !blocked(await other.from("saved_pages").select("number")));
  check("nobody else sees them", blocked(await owner.from("saved_pages").select("number").eq("number", draft.slug)));
  check("nobody else can remove them", blocked(await owner.from("saved_pages").delete().eq("number", draft.slug).select()));
  check("visitor cannot read saved pages", blocked(await anon.from("saved_pages").select("number")));
  check("a page cannot be saved in someone else's name",
    !!(await owner.from("saved_pages").insert({ user_id: otherUser.id, number: "1234567890", kind: "company" })).error);
  // Visitor details and tap counts.
  const lead = { target_number: draft.slug, visitor_name: "Visitor", visitor_phone: "+911234567890" };
  check("a visitor can leave details", !(await anon.rpc("send_lead", lead)).error);
  check("details need a phone or an email", !!(await anon.rpc("send_lead", { target_number: draft.slug, visitor_name: "x" })).error);
  check("details cannot go to a page that does not exist", !!(await anon.rpc("send_lead", { ...lead, target_number: "1000000000" })).error);
  check("the owner sees them", !blocked(await owner.from("leads").select("id").eq("account_id", account.id)));
  check("the owner can mark one contacted", !blocked(await owner.from("leads").update({ status: "contacted" }).eq("account_id", account.id).select("id")));
  check("the owner cannot rewrite what was sent", !!(await owner.from("leads").update({ name: "Changed" }).eq("account_id", account.id)).error);
  check("other account cannot change their status", blocked(await other.from("leads").update({ status: "done" }).eq("account_id", account.id).select("id")));
  check("visitor cannot read them", blocked(await anon.from("leads").select("id")));
  check("other account cannot read them", blocked(await other.from("leads").select("id").eq("account_id", account.id)));
  check("other account cannot delete them", blocked(await other.from("leads").delete().eq("account_id", account.id).select()));
  await anon.rpc("record_tap", { target_number: draft.slug, kind: "call" });
  check("a tap is counted for the owner", !blocked(await owner.from("analytics_events").select("id").eq("event_type", "call").eq("business_id", draft.id)));
  // Sent all at once, from one address: two were sent above, so eight more are let in.
  const burst = await Promise.all(Array.from({ length: 20 }, () => anon.rpc("send_lead", lead)));
  check("one address cannot fill the contact list", burst.filter((r) => !r.error).length <= 10);
  check("nobody can read the sender list", blocked(await anon.from("lead_senders").select("sender")) && blocked(await owner.from("lead_senders").select("sender")));
  await service.from("leads").delete().eq("account_id", account.id);
  await service.from("lead_senders").delete().eq("account_id", account.id);
  // Team cards and scanned contacts.
  const person = (await owner.from("team_members").insert({ account_id: account.id, business_id: draft.id, name: "Team Person" }).select("id, number").single()).data;
  check("a team member's link must be a web address", !!(await owner.from("team_members").update({ linkedin_url: "market://x" }).eq("id", person.id)).error);
  check("owner can add a team member with a 10-digit number", /^[0-9]{10}$/.test(person?.number ?? ""));
  const cardOf = async () => (await anon.rpc("public_member", { target_number: person.number }, { get: true })).data;
  check("visitor with the number sees the card", (await cardOf())?.name === "Team Person");
  check("visitor cannot list the team", blocked(await anon.from("team_members").select("id")));
  check("other account cannot see the team", blocked(await other.from("team_members").select("id").eq("account_id", account.id)));
  check("other account cannot add to our company",
    !!(await other.from("team_members").insert({ account_id: otherAccount.id, business_id: draft.id, name: "Intruder" })).error);
  check("a member is not on the company page unless chosen", (await visit()).team_members.length === 0);
  await owner.from("team_members").update({ show_on_company: true }).eq("id", person.id);
  check("a chosen member is on the company page", (await visit()).team_members.length === 1);
  check("details can be left on a team card", !(await anon.rpc("send_lead", { ...lead, target_number: person.number })).error);
  await owner.from("team_members").update({ published: false }).eq("id", person.id);
  check("a card that is off cannot be opened", !(await cardOf())?.number);
  await owner.from("team_members").update({ published: true }).eq("id", person.id);
  await owner.from("businesses").update({ status: "draft" }).eq("id", draft.id);
  check("a card is closed while its company is a draft", !(await cardOf())?.number);
  await owner.from("businesses").update({ status: "published" }).eq("id", draft.id);
  const scanned = { account_id: account.id, name: "Card", phone: "+911234567890", source: "scan" };
  check("owner can save a scanned contact", !(await owner.from("leads").insert(scanned)).error);
  check("visitor cannot insert contacts directly", !!(await anon.from("leads").insert(scanned)).error);
  check("other account cannot add contacts to ours", !!(await other.from("leads").insert(scanned)).error);
  await service.from("leads").delete().eq("account_id", account.id);
  check("owner can delete a company", !blocked(await owner.from("businesses").delete().eq("id", draft.id).select()));

  // Self-registration.
  const newcomer = make(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const signUp = await newcomer.auth.signUp({ email: `new-${Date.now()}@example.com`, password });
  newcomerId = signUp.data.user?.id;
  check("a new person can register", !signUp.error && !!signUp.data.session);
  check("before setup they can write nothing", !!(await newcomer.from("businesses").insert({ account_id: account.id, company_name: "x" })).error);
  check("they cannot join an existing account", !!(await newcomer.from("account_members").insert({ account_id: account.id, user_id: newcomerId, role: "owner" })).error);
  const first = await newcomer.rpc("create_my_account", { display_name: "New person" });
  newAccountId = first.data;
  check("setup creates their own account", !!first.data && first.data !== account.id);
  check("setup twice does not make a second account", (await newcomer.rpc("create_my_account", { display_name: "N" })).data === first.data);
  check("they cannot see our draft profile data", blocked(await newcomer.from("account_members").select("user_id").eq("account_id", account.id)));
  check("they cannot add a second profile", !!(await newcomer.from("profiles").insert({ account_id: first.data, full_name: "x" })).error);
  const many = [];
  for (let i = 0; i < 11; i++) many.push((await newcomer.from("businesses").insert({ account_id: first.data, company_name: "x" })).error);
  check("ten companies allowed, the eleventh refused", many.slice(0, 10).every((e) => !e) && !!many[10]);
  const sole = async () => (await newcomer.rpc("sole_owned_accounts")).data?.join();
  check("visitor cannot ask which accounts go", !!(await anon.rpc("sole_owned_accounts")).error);
  check("their own account is listed for removal", (await sole()) === first.data);
  await service.from("account_members").insert({ account_id: first.data, user_id: otherUser.id, role: "owner" });
  check("a shared account is not listed, so its files stay", (await sole()) === "");
  await service.from("account_members").delete().eq("account_id", first.data).eq("user_id", otherUser.id);
  check("visitor cannot delete accounts", !!(await anon.rpc("delete_my_account")).error);
  check("a person can delete their own account", !(await newcomer.rpc("delete_my_account")).error);
  check("their account and companies are gone", blocked(await service.from("businesses").select("id").eq("account_id", first.data))
    && blocked(await service.from("accounts").select("id").eq("id", first.data)));
  check("their sign-in is gone", !!(await service.auth.admin.getUserById(newcomerId)).error);
  check("other accounts are untouched", !blocked(await service.from("accounts").select("id").eq("id", account.id)));
  newcomerId = newAccountId = undefined;
} finally {
  await service.storage.from("documents").remove([path]);
  await service.from("businesses").delete().eq("id", draft.id);
  await service.from("businesses").delete().eq("account_id", otherAccount.id);
  await service.from("accounts").delete().eq("id", otherAccount.id);
  await service.auth.admin.deleteUser(otherUser.id);
  await service.auth.admin.deleteUser(editorUser.id);
  if (newAccountId) await service.from("accounts").delete().eq("id", newAccountId);
  if (newcomerId) await service.auth.admin.deleteUser(newcomerId);
}
console.log(failed ? `${failed} FAILED` : "all passed");
process.exit(failed ? 1 : 0);
