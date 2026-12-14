import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'

// Secrets: RESEND_API_KEY (required for the form), CONTACT_TO and CONTACT_FROM.
// CONTACT_FROM must be an address on a domain verified in Resend, e.g.
// "Portfolio <contact@yourdomain.com>". ADMIN_TOKEN (required to publish from
// the CMS). Without the key the form reports that it is not set up, and the
// CMS writes are refused, instead of pretending to work.
type Env = {
  ASSETS: Fetcher
  CONTENT: DurableObjectNamespace
  RESEND_API_KEY?: string
  CONTACT_TO?: string
  CONTACT_FROM?: string
  ADMIN_TOKEN?: string
}

const app = new Hono<{ Bindings: Env }>()

// The form owner's address stays in a secret, never in the page.
const notifyTo = (env: Env) => env.CONTACT_TO ?? 'contact.iqbalsaepul@gmail.com'

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

app.use('/api/contact', bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }))

// The downloadable single-file page opens from disk, so it posts here from a
// "null" origin. Local previews and the Cloudflare deployment are allowed too.
const allowedOrigin = (origin: string) =>
  origin === 'null' ||
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
  /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(workers\.dev|pages\.dev)$/.test(origin)

app.use(
  '/api/contact',
  cors({ origin: (origin) => (origin && allowedOrigin(origin) ? origin : undefined), allowMethods: ['POST', 'OPTIONS'], allowHeaders: ['content-type'], maxAge: 86400 }),
)

app.get('/api/health', (c) => c.json({ ok: true }))

app.post('/api/contact', async (c) => {
  const body = await c.req.json<{ name?: unknown; email?: unknown; message?: unknown; company?: unknown }>().catch(() => null)
  const name = clean(body?.name, 120)
  const email = clean(body?.email, 160)
  const message = clean(body?.message, 3000)
  const company = clean(body?.company, 200)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (message.length < 10) return c.json({ error: 'Write at least a few words about the role or project.' }, 400)
  // Bots fill a field people cannot see.
  if (company) return c.json({ ok: true })

  const env = c.env ?? ({} as Env)
  const key = env.RESEND_API_KEY
  if (!key) return c.json({ error: 'The form is not connected yet. Try again later.' }, 503)

  const text = `From: ${name || 'No name'} <${email}>\n\n${message}`
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM ?? 'Portfolio contact <onboarding@resend.dev>',
      to: [notifyTo(env)],
      reply_to: email,
      subject: `Website message from ${name || email}`,
      text,
      html: `<p><strong>From:</strong> ${escape(name || 'No name')} &lt;${escape(email)}&gt;</p><p style="white-space:pre-wrap">${escape(message)}</p>`,
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('Resend failed', response.status, detail.slice(0, 500))
    return c.json({ error: 'The message could not be sent. Please try again later.' }, 502)
  }
  return c.json({ ok: true })
})

// Published site content. The CMS reads it on load and writes it on publish.
// One Durable Object holds the document, so a saved edit is visible to every
// visitor without a redeploy.
const contentStore = (env: Env) => env.CONTENT.get(env.CONTENT.idFromName('site'))

app.get('/api/content', async (c) => {
  const env = c.env ?? ({} as Env)
  if (!env.CONTENT) return c.json({ error: 'Content storage is not configured.' }, 503)
  const response = await contentStore(env).fetch('https://content/')
  return new Response(response.body, { status: response.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
})

app.put('/api/content', bodyLimit({ maxSize: 512 * 1024, onError: (c) => c.json({ error: 'Content is too large to publish.' }, 413) }), async (c) => {
  const env = c.env ?? ({} as Env)
  if (!env.ADMIN_TOKEN) return c.json({ error: 'ADMIN_TOKEN is not set on the Worker yet.' }, 503)
  const token = c.req.header('x-cms-token') ?? ''
  if (token !== env.ADMIN_TOKEN) return c.json({ error: 'That admin token is not correct.' }, 401)
  if (!env.CONTENT) return c.json({ error: 'Content storage is not configured.' }, 503)

  const body = await c.req.text()
  try {
    const parsed = JSON.parse(body) as { content?: unknown; theme?: unknown }
    if (!parsed || typeof parsed !== 'object' || !parsed.content || !parsed.theme) throw new Error('shape')
  } catch {
    return c.json({ error: 'Content must be a JSON document with content and theme.' }, 400)
  }

  const response = await contentStore(env).fetch('https://content/', { method: 'PUT', body, headers: { 'content-type': 'application/json' } })
  return new Response(response.body, { status: response.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
})

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app

// The document store. `storage` is the SQLite-backed key-value API that ships
// with Durable Objects, so one JSON document is enough for the whole site.
export class ContentStore {
  constructor(private readonly state: DurableObjectState) {}

  async fetch(request: Request) {
    if (request.method === 'GET') {
      const stored = await this.state.storage.get<unknown>('content')
      if (!stored) return Response.json({ error: 'Nothing is published yet.' }, { status: 404 })
      return Response.json(stored, { headers: { 'cache-control': 'no-store' } })
    }
    if (request.method === 'PUT') {
      const body = await request.json<unknown>().catch(() => null)
      if (!body) return Response.json({ error: 'Body must be JSON.' }, { status: 400 })
      await this.state.storage.put('content', body)
      return Response.json({ ok: true, savedAt: new Date().toISOString() })
    }
    return Response.json({ error: 'Method not allowed.' }, { status: 405 })
  }
}
