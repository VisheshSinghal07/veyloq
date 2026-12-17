# VEYLOQ

One link for a business owner and all their companies, one link per company, and
a private dashboard to manage them.

| Address | What it is |
|---|---|
| `/` | Landing page |
| `/demo` | A public demo with invented content, from `src/lib/demo.ts`; its pictures are in `public/demo`, the landing page films in `public/media` |
| `/register`, `/admin/login` | Create a login, sign in |
| `/forgot`, `/reset` | Reset a forgotten password |
| `/p/[number]` | A team member's card |
| `/privacy`, `/terms` | Privacy notice and terms |
| `/u/{number}` | An owner's profile with all their companies |
| `/{number}` | One company's page |

Anyone can register. Each person gets a private account (up to 10 companies).

Needs Node.js 22.18 or newer.

```powershell
npm install
```

## Run it without a database

```powershell
npm run dev
```

Open http://localhost:3000. The site shows the sample content in
`src/lib/sample-content.ts`. The dashboard needs a database.

## Run it with the dashboard (local)

Needs Docker Desktop running.

```powershell
npm run db:start
```

The first start downloads several images. It prints an API URL, a publishable key
and a service-role (secret) key. Create `.env.local`:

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

## Which database you are using

| Where | Settings file | Database |
|---|---|---|
| `npm run dev` or `npm run build` on this computer | `.env.local` | Local (Docker) |
| The deployed site | `.env.production` and Vercel | Supabase project |

`.env.local` wins over `.env.production` on your computer, so keep it pointing at
`http://127.0.0.1:54321`. `npx supabase db push` changes the live database.

## Publish for real

1. Create a Supabase project.
2. Apply the schema: `npx supabase login`, `npx supabase link`, then
   `npx supabase db push`.
3. In the Supabase dashboard, under Authentication:
   - leave "Allow new users to sign up" **on**;
   - set the Site URL to your site, and add `https://your-site/auth/confirm` to
     the redirect URLs;
   - set up email sending (below). The built-in one only delivers to your
     project's team members, so other people never get the confirmation email.
4. Register on the site itself. No setup script is needed.
5. In Vercel, set `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL`.
   Do not add the service-role key or the admin password there.
6. Deploy, sign in, fill in the content, and test a WhatsApp preview.

Do not print QR codes until the domain is final.

## Email sending (Nodemailer)

Supabase hands each account email to `/auth/send-email`, and the site sends it
through your mailbox with Nodemailer. Any SMTP mailbox works.

1. Get SMTP details. For Gmail: turn on 2-Step Verification, create an
   [app password](https://myaccount.google.com/apppasswords), and use it below.
   Gmail allows only a few hundred messages a day.
2. In Supabase: Authentication > Hooks > Add hook > **Send Email**, type HTTPS,
   URL `https://your-site/auth/send-email`. Generate the secret and copy it, but
   do not create the hook yet.
3. In Vercel: Settings > Environment Variables (Production):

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

Once the hook is on, Supabase sends nothing itself. If registration stops
working, disable the hook and check the Vercel logs.

## Using the dashboard

| Page | What it does |
|---|---|
| Overview | Company counts and visits |
| Companies | Add, edit, upload logo, banner and PDFs, preview, publish, deactivate, delete |
| My profile | Your name, photo, introduction, achievements and contacts |
| Contacts | Scan paper cards; search, message, track and export the people who shared their details |
| Customize | Colours, font, corner shape, button style, page background and animation of your public pages. Default is black and gold |
| Sharing | Links and QR codes |

A new company is a private draft until you press **Publish**.

Two roles exist: `owner` can delete companies, `editor` cannot. Extra
administrators are added in the Supabase dashboard (create the user, then add a
row in `account_members`).

## Checks

```powershell
npm run typecheck
```

```powershell
npm run test:access
```

The second one needs the local database with sample data. It refuses to run
against a remote one.

## Limits to know

- "Forgot password" emails need email sending set up (see above). Without it,
  reset passwords in the Supabase dashboard.
- Registration is open: strangers can publish pages on your domain and use your
  storage. There is no moderation screen; remove accounts in the Supabase dashboard.
- Large images are shrunk to 1600 px on their longest side before upload.
  Images uploaded earlier stay as they are.
- Logos in link previews must be PNG or JPG. WebP logos show the monogram there.
- Visit counts can be inflated by anyone who calls the counting function. Add
  rate limiting before relying on them.
- Logos, banners and photos are reachable by anyone with their address, even for
  drafts. Documents are private until the company is published.
