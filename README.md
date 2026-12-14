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
- A CMS at `/admin`: edit every field, upload images, reorder or hide sections,
  change the palette and typography, export and import JSON, and publish.

## Run it

```sh
bun install
bun run dev        # http://localhost:5173  (site)  /admin (studio)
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
| `ADMIN_TOKEN` | Password for publishing from `/admin`. Without it, publish returns 503. |
| `RESEND_API_KEY` | Sends the contact form by email. Without it, the form says it is not connected. |
| `CONTACT_TO` | Your inbox. Defaults to `contact.iqbalsaepul@gmail.com`. |
| `CONTACT_FROM` | An address on a domain verified in Resend. |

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
