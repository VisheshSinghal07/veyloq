# ◆ VEYLOQ

**One identity, infinite connections.** A digital business card for owners who run more than one
business: one link for the person and all their companies, one link for each company, a private
dashboard to manage them, and an Android app.

**[Open the website](https://veyloqinfo.vercel.app)** · **[See the demo](https://veyloqinfo.vercel.app/demo)** · **[⬇ Download the Android app](../../releases/latest/download/veyloq.apk)**

| Dashboard | Contacts | Sharing | A profile |
|---|---|---|---|
| ![Dashboard overview](public/media/screen-overview.jpg) | ![Contacts](public/media/screen-contacts.jpg) | ![Sharing](public/media/screen-share.jpg) | ![Profile page](public/media/screen-profile-top.jpg) |

## Contents

- [What it does](#what-it-does)
- [The Android app](#the-android-app)
- [Built with](#built-with)
- [How it fits together](#how-it-fits-together)
- [Run it on your computer](#run-it-on-your-computer)
- [Publish it for real](#publish-it-for-real)
- [Account emails](#account-emails)
- [Build the Android app](#build-the-android-app)
- [Security](#security)
- [Limits to know](#limits-to-know)

## What it does

### For the people you meet

- **One link for everything.** An owner's page introduces them and lists all their companies.
- **Or one company only.** Each company has its own page, colours, logo, gallery, products and documents.
- **Team cards** for people who work in a company.
- **Save contact** puts the details straight into the phone, including several phone numbers.
- **Call, WhatsApp and email** in one tap, and visitors can leave their own details.
- **No sign-up and no app needed** to view a page.

### For the owner

| Area | What you can do |
|---|---|
| Overview | Visits, taps and company counts |
| Companies | Add, edit, upload logo, banner, gallery and PDFs, preview, publish, deactivate, delete (up to 10) |
| My profile | Name, photo, introduction, achievements and contacts |
| Contacts | Scan paper cards with the camera; search, message, track and export leads |
| Customize | Colours, font, corner shape, button style, page background and animation |
| Sharing | Links, branded QR codes, a QR card you can save or send as a picture |

A new company is a private draft until you press **Publish**.

### Sharing that looks like you

- Links show a banner in WhatsApp, LinkedIn and email, with the person's photo or the company logo.
- QR codes carry the VEYLOQ mark and come as a printable card (PNG) or a vector file (SVG).
- NFC cards: write your link to a blank card and it opens your page when tapped.

### Addresses

| Address | What it is |
|---|---|
| `/` | Landing page |
| `/demo` | A public demo with invented content |
| `/u/{number}` | An owner's profile with all their companies |
| `/{number}` | One company's page |
| `/p/{number}` | A team member's card |
| `/register`, `/admin/login` | Create a login, sign in |
| `/forgot`, `/reset` | Reset a forgotten password |
| `/admin` | The dashboard |
| `/privacy`, `/terms` | Privacy notice and terms |

Numbers are 10 random digits, so a page is found only by someone who was given its link.
A link is permanent: the database refuses to change its number, so printed cards and QR codes keep
working. It ends only when the page, or the whole account, is deleted.

## The Android app

**[⬇ Download veyloq.apk](../../releases/latest/download/veyloq.apk)** (Android 7 or newer, 64-bit, about 38 MB)

1. Open the link on your Android phone and download the file.
2. Open it. If Android asks, allow your browser to install apps.
3. Sign in with the same account as the website.

In the app you can:

- see your visits and taps, and show your QR code from the home screen
- write your link to an NFC card, with a guide to connecting it
- add and edit companies and your profile
- scan paper business cards (read on the phone itself) and keep contacts
- open other people's VEYLOQ links natively, save them and add them to your phone contacts
- look at saved pages without a signal

**iPhone:** there is no iPhone app. Open the website in Safari, tap **Share**, then
**Add to Home Screen**.

Not yet in the app: Google sign-in, and editing galleries, documents, team cards and colours
(these open on the website).

## Built with

| Part | Technology |
|---|---|
| Website and dashboard | Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript |
| Database, sign-in, files | Supabase (Postgres with Row Level Security, Auth, Storage) |
| Android app | Expo and React Native, with an NFC library and Google ML Kit text recognition |
| Card scanning on the web | Tesseract.js, in the browser |
| Email | Nodemailer through your own mailbox |
| Hosting | Vercel |

## How it fits together

```
Visitor (mostly on a phone, from WhatsApp)          Owner
        │                                             │
        ▼                                             ▼
┌──────────────────── Next.js on Vercel ─────┐   Android app
│ Public pages   /u/…   /{company}   /p/…    │        │
│ Link banners, contact files, QR codes      │        │
│ Dashboard      /admin/…                    │        │
└──────────────────────┬─────────────────────┘        │
                       ▼                              ▼
             Supabase: Postgres + Auth + Storage (Row Level Security)
```

| Folder | What is in it |
|---|---|
| `src/app/` | Pages and routes |
| `src/components/` | Interface pieces, including the landing page and dashboard |
| `src/lib/` | Data access, themes, QR codes, contact files, link banners |
| `supabase/migrations/` | The database schema and access rules |
| `mobile/` | The Android app ([its own notes](mobile/README.md)) |
| `scripts/` | Setup and checks |
| `docs/` | [Architecture notes](docs/ARCHITECTURE.md) |

## Run it on your computer

Needs Node.js 22.18 or newer.

```powershell
npm install
```

### Without a database

```powershell
npm run dev
```

Open http://localhost:3000. The site shows the sample content in `src/lib/sample-content.ts`.
The dashboard needs a database.

### With the dashboard

Needs Docker Desktop running.

```powershell
npm run db:start
```

The first start downloads several images. It prints an API URL, a publishable key and a
service-role (secret) key. Create `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
NEXT_PUBLIC_SAMPLE_CONTENT=true
SUPABASE_SERVICE_ROLE_KEY=<service role key>
ADMIN_EMAIL=owner@example.com
ADMIN_PASSWORD=<at least 12 characters>
```

Create the owner account with the sample companies, then start the site:

```powershell
node --env-file=.env.local scripts/setup-admin.mjs --sample
```

```powershell
npm run dev
```

Sign in at http://localhost:3000/admin with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

### Which database you are using

| Where | Settings file | Database |
|---|---|---|
| `npm run dev` or `npm run build` on your computer | `.env.local` | Local (Docker) |
| The deployed site | Vercel environment variables | Your Supabase project |

Keep `.env.local` pointing at `http://127.0.0.1:54321`. `npx supabase db push` changes the live
database.

### Checks

```powershell
npm run typecheck
```

```powershell
npm run test:access
```

The second one needs the local database with sample data. It refuses to run against a remote one.

## Publish it for real

1. Create a Supabase project.
2. Apply the schema: `npx supabase login`, `npx supabase link`, then `npx supabase db push`.
3. In the Supabase dashboard, under Authentication:
   - leave "Allow new users to sign up" **on**;
   - set the Site URL to your site, and add `https://your-site/auth/confirm` to the redirect URLs;
   - set up [account emails](#account-emails). The built-in sender only delivers to your project's
     team members, so other people never get the confirmation email.
4. In Vercel, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
   `NEXT_PUBLIC_SITE_URL`. Do not add the service-role key or the admin password there.
5. Deploy, register on the site, fill in the content, and test a WhatsApp preview.

Do not print QR codes until the domain is final.

If you change the domain, also change it in `mobile/src/config.ts`, `mobile/app.json` and
`public/.well-known/assetlinks.json` (with your own signing certificate), so that links open in
your app.

## Account emails

Supabase hands each account email to `/auth/send-email`, and the site sends it through your
mailbox. Any SMTP mailbox works.

1. Get SMTP details. For Gmail: turn on 2-Step Verification, create an
   [app password](https://myaccount.google.com/apppasswords), and use it below. Gmail allows only
   a few hundred messages a day.
2. In Supabase: Authentication > Hooks > Add hook > **Send Email**, type HTTPS, URL
   `https://your-site/auth/send-email`. Generate the secret and copy it, but do not create the
   hook yet.
3. In Vercel, add these environment variables (Production):

   | Name | Value |
   |---|---|
   | `SMTP_HOST` | `smtp.gmail.com` |
   | `SMTP_PORT` | `465` |
   | `SMTP_USER` | your Gmail address |
   | `SMTP_PASSWORD` | the app password |
   | `SEND_EMAIL_HOOK_SECRET` | the secret from step 2 |

   `MAIL_FROM` is optional; it defaults to `VEYLOQ <SMTP_USER>`.
4. Redeploy, so the site picks up the values.
5. Create the hook in Supabase, then register with a fresh address to test.

Once the hook is on, Supabase sends nothing itself. If registration stops working, disable the
hook and check the Vercel logs.

## Build the Android app

See [mobile/README.md](mobile/README.md). Release builds are signed with a private key that is not
in this repository. To publish a new version, raise `version` and `android.versionCode` in
`mobile/app.json`, build and sign it, and attach the file to a new GitHub release named
`veyloq.apk`. The download link above always points at the latest release.

## Security

- Row Level Security on every table. Visitors cannot read any table; public pages use database
  functions that need the exact number and return published content only, so nothing can be listed.
- The publishable key is public by design. **Every column of a published page is returned to anyone
  with its link**, so private notes must not be stored there.
- The service-role key stays on your computer. Keys and passwords are not in this repository.
- Uploads are limited by size and type, and paths are scoped to the account. Documents are private
  until the company is published.
- Input is validated on the server, and saved web addresses are always `https:`.

## Limits to know

- "Forgot password" emails need [account emails](#account-emails) set up.
- Registration is open: strangers can publish pages on your domain and use your storage. There is
  no moderation screen; remove accounts in the Supabase dashboard.
- Large images are shrunk to 1600 px on their longest side before upload.
- Logos in link banners must be PNG or JPG. WebP logos show the monogram there.
- Visit counts can be inflated by anyone who calls the counting function.
- Logos, banners and photos are reachable by anyone with their address, even for drafts.
