# Iqbal Saepul Uyun: portfolio and content studio

A working portfolio for an IT infrastructure and operations engineer, with a
built-in CMS. The site and the CMS are one app: React and Vite on the front,
Hono on a Cloudflare Worker, content stored in a Durable Object.

## What is inside

- Home with four hero layouts, three work layouts, a services accordion, a
  credentials panel and a full experience list.
- A case page for every entry, an about page with the full history (roles,
  education, certificates, honors, skills, languages, volunteering, LinkedIn
  recommendations), and a working contact form.
- Six complete themes (Paper, Terminal, Editorial, Blueprint, Studio, Cinema).
  Each one sets colours, both fonts, corner radius, density, hero layout, work
  layout and navigation. Visitors can switch themes from the palette button;
  the CMS sets the default.
- A CMS at `/admin` behind a login at `/admin/login`: edit every field, upload
  images, reorder, hide, add or delete sections, edit languages, volunteering
  and companies, change the palette and typography, export and import JSON,
  and publish. Every collection on the site has add, edit and delete controls.

## Run it

```sh
bun install
bun run dev        # http://localhost:5173  (site)  /admin/login (studio)
bun run build      # dist/client + dist/portfolio/index.js
bun run typecheck
bun run test
```

## Where the content lives

`src/data/content.ts` is the default document: site copy, hero, section order,
projects, roles, education, certificates, honors, skills, languages,
volunteering, recommendations and contact text. `src/data/themes.ts` holds the
theme presets.

The CMS reads and writes `{ content, theme }`. In order of priority:

1. The published copy saved on the Worker (`GET /api/content`).
2. The local draft in this browser (`localStorage`).
3. `src/data/content.ts`.

Every edit saves a local draft, so a refresh never loses work. Publish writes
the document to a Durable Object through `PUT /api/content`, and from then on
every visitor gets it. Export JSON keeps a backup and moves a draft between
devices. Import loads one back.

## Admin access and security

- `/admin` and `/admin/*` answer with a redirect to `/admin/login` unless the
  request carries a valid session cookie. The Worker checks the cookie again on
  every publish; there is no token in the page or in browser storage.
- Sign in at `/admin/login` with the `ADMIN_TOKEN` secret. The Worker compares
  the password in constant time and answers with an HttpOnly, Secure,
  SameSite=Strict cookie that expires after 8 hours. The cookie is signed with
  HMAC-SHA256 using `ADMIN_TOKEN` as the key, so changing the password signs
  every session out. `POST /api/auth/logout` clears it.
- `PUT /api/content` needs the session cookie, a same-origin request and valid
  JSON with `content` and `theme`, up to 512 KB.
- Rate limits are kept per IP in the Durable Object: login 10 attempts per 15
  minutes, contact form 5 messages per 10 minutes, publish 30 per 10 minutes.
  Over the limit the API answers 429 with `Retry-After`.
- Every response carries a Content-Security-Policy, HSTS, `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and
  `Cross-Origin-Opener-Policy`.
- Contact input is trimmed to a length limit and stripped of control characters
  before validation, and HTML in the email is escaped. Contact CORS allows the
  site itself, local previews, a `null` origin (the one-file download) and any
  origin listed in `ALLOWED_ORIGIN`; other sites are refused.
- The public footer no longer links to the studio. Open `/admin/login` directly.

## Images

Project photos are in `public/images`. Each project also has its own
`fallback` URL, chosen for that subject: an office for the company role, a
server room for operations, a lock for identity and access, a cinema for the
film organisation, analytics for data management, traffic for the city
transport agency, a gavel for the auction platform, a technician for the ITSM
build, a campus for the school site, a camera for the film project. The
portrait has its own fallback too. A missing or broken photo never leaves a
plain box.

## Deploy on Cloudflare

Build command `npm run build`, deploy command `npx wrangler deploy`. The Worker
config already declares the `ContentStore` Durable Object and its migration, so
no extra resource has to be created.

Set these secrets on the Worker (Settings, Variables and Secrets):

| Name | Purpose |
| --- | --- |
| `ADMIN_TOKEN` | Admin password for `/admin/login`, and the key that signs the session cookie. Without it, login and publish return 503. |
| `RESEND_API_KEY` | Sends the contact form by email. Without it, the form says it is not connected. |
| `CONTACT_TO` | Your inbox. Defaults to `contact.iqbalsaepul@gmail.com`. |
| `CONTACT_FROM` | An address on a domain verified in Resend. |
| `ALLOWED_ORIGIN` | Optional. Extra origins, comma separated, that may post the contact form (for a copy of `portfolio.html` hosted elsewhere). |

Then test the form:

```sh
curl -X POST https://your-domain/api/contact \
  -H 'content-type: application/json' \
  -d '{"name":"Test","email":"you@example.com","message":"Hello from the contact form."}'
```

It must answer `{"ok":true}`.

## One-file download

`bun run build:single` writes `portfolio.html` with the script, both fonts and
every local photo inside the file. It uses hash routes and posts the form to
`/api/contact` on the host that serves it. `bun scripts/check-single.mjs`
checks that nothing points at an outside file.
