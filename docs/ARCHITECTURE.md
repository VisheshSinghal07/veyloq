# Architecture

One person, several businesses, one digital identity. Each company also stands on its own.

## 1. Shape of the system

```
Visitor (mostly a phone, from WhatsApp)
   │
   ▼
Next.js on Vercel
   ├── Public pages (prerendered)    /            /{company}
   ├── Generated assets              link previews, vCards
   ├── Admin (stage 2, protected)    /admin/…
   └── Repository layer  src/lib/repository.ts
            │
            ├── no database configured: sample content   src/lib/sample-content.ts
            └── otherwise: Supabase (Postgres + Auth + Storage, Row Level Security)
```

Public pages only talk to the repository layer. The dashboard talks to Supabase
directly as the signed-in member, so Row Level Security applies to it too. Files
upload from the browser straight to storage, and documents are served through
`/files/{id}`, which issues a short-lived signed link.

| Decision | Choice | Why |
|---|---|---|
| Rendering | Prerendered pages; admin saves trigger revalidation | Fast on slow networks, and link previews work for crawlers |
| Animation | CSS and IntersectionObserver, no animation library | Smaller download. Framer Motion can be added if a later effect needs it |
| Sharing | Native share sheet, plain share URLs, client-side QR | No third-party scripts and no tracking |
| Company branding | Two brand colours per company, applied as CSS variables | One design system, separate identities |

## 2. Pages and URLs

| URL | Purpose |
|---|---|
| `/u/{number}` | One owner: introduction, companies, background, contact |
| `/{number}` | One company only |
| `/u/{number}/contact.vcf`, `/{number}/contact.vcf` | Save to phone contacts |
| `/admin`, `/admin/login` | Sign in and overview |
| `/admin/companies/{id}` | Edit, upload, publish, make a new link |
| `/admin/preview`, `/admin/preview/{number}` | See drafts before publishing |
| `/admin/profile`, `/admin/sharing` | Owner details (and account deletion), QR codes and links |
| `/admin/saved` | Contacts: details visitors left, and pages you saved |
| `/forgot`, `/reset` | Ask for a password reset link, choose a new password |
| `/p/[number]` | A team member's card |
| `/privacy`, `/terms` | Privacy notice and terms |

Each number is 10 random digits, so a page can only be opened by someone who was
given its link. "New link" replaces the number and the old link stops working.
Anyone who has a link can forward it; there is no PIN or per-visitor access.

## 3. User flows

1. **Introduce everything.** Owner shares `/u/{number}` → visitor reads the introduction →
   picks a company → calls, messages or downloads the catalogue.
2. **Introduce one company.** Owner shares `/{number}` → visitor sees that company
   alone. The "All businesses" link appears only if the visitor came from the
   owner page in the same tab.
3. **In person.** Owner opens Share → shows the QR code.
4. **Manage.** Sign in → edit → preview draft → publish.

## 4. Database

Full SQL: [`supabase/migrations/20261212144424_init.sql`](../supabase/migrations/20261212144424_init.sql).

```
accounts ─┬─ account_members ── auth.users
          ├─ profiles               (master identity)
          ├─ businesses ─┬─ business_links
          │              ├─ business_documents   (catalogue, brochure, certification…)
          │              └─ business_offerings   (products and services)
          └─ analytics_events
```

Changes from the brief's suggested entities:

- **`accounts` + `account_members`** instead of a bare `owner_id`. Several
  administrators, roles and future SaaS customers need no restructuring.
- **`status` (draft / published / archived)** instead of `is_active`, so a
  profile can be previewed before it is public.
- **`analytics_events`** (one row per event) instead of a visitor counter, so
  source, QR traffic and clicks can be reported later.
- **`highlights`, `about`, `tagline`, `maps_url`** added for the company page.

## 5. Development stages

| Stage | Content | State |
|---|---|---|
| 1 | Design system, master page, company pages, sharing, QR, vCard, downloads, link previews | Done |
| 2 | Schema, sign-in, dashboard, uploads, preview, publish, basic visit counts | Done on a local Supabase |
| 3 | Cloud Supabase project, real content, custom domain, Vercel, test previews in WhatsApp | Next |
| 4 | Analytics for QR traffic, clicks and downloads | Later |
| 5 | SaaS: sign-up, plans, custom domains, themes, AI writing help | Later |

## 6. Security

- Row Level Security on every table. Anonymous visitors cannot read any table.
  Public pages use the `public_*` database functions, which need the exact number
  or id and return published content only, so nothing can be listed.
- The anon key is public by design, and **every column of a published row is
  returned to anyone with its link**. Private notes must go in a separate table.
- Sign-up disabled. Accounts and members are created by an administrator.
- The service-role key stays on the server, in environment variables. It never
  gets a `NEXT_PUBLIC_` prefix.
- Admin routes check the session on the server, in addition to RLS.
- Uploads: size and MIME limits on the bucket, paths scoped to the account,
  documents in a private bucket served through signed links. SVG is not accepted
  as an upload because it can carry script.
- Input validated with Zod on the server, not only in the form. Saved web
  addresses are always `https:`.
- A document may only point inside its own account folder, so one account cannot
  publish another account file.
- The analytics function is open to anonymous callers, so counts can be
  inflated. Add rate limiting before relying on them.

## 7. Performance

- Server components by default. Client code only for share, reveal and card light.
- Artwork is CSS and SVG, so sample pages ship no image files.
- Uploaded logos and photos go through `next/image`.
- Fonts are self-hosted by `next/font`.
- `prefers-reduced-motion` turns animation off.
- Link preview images must stay well under 600 KB or WhatsApp may skip them.
