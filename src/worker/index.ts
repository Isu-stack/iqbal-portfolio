import { Hono, type Context, type Next } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { cors } from 'hono/cors'

import { defaultContent } from '../data/content'
import type { Content } from '../data/types'
import {
  hashPassword,
  randomToken,
  supabaseCreateAdmin,
  supabaseGetAdmin,
  supabaseGetAdminByEmail,
  supabaseGetContent,
  supabaseSetOtp,
  supabaseUpdateAdmin,
  supabaseClearOtp,
  verifyPassword,
} from '../lib/supabase'
import { llmsFullTxt, llmsTxt, robotsTxt, sitemapXml } from '../seo/files'
import { buildSeo, isPublicRoute, normalizeOrigin, normalizePath, renderHead, resolveRoute } from '../seo/meta'
import { renderSnapshot } from '../seo/snapshot'

// Secrets: RESEND_API_KEY (required for the form), CONTACT_TO and CONTACT_FROM.
// CONTACT_FROM must be an address on a domain verified in Resend, e.g.
// "Portfolio <contact@yourdomain.com>". ADMIN_TOKEN is the admin password and
// the key that signs the session cookie. ALLOWED_ORIGIN is optional: extra
// origins (comma separated) allowed to post the contact form, for a copy of
// portfolio.html hosted somewhere else.
type Env = {
  ASSETS: Fetcher
  CONTENT: DurableObjectNamespace
  RESEND_API_KEY?: string
  CONTACT_TO?: string
  CONTACT_FROM?: string
  ADMIN_TOKEN?: string
  SESSION_SECRET?: string
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  ALLOWED_ORIGIN?: string
  /** Public site origin, e.g. https://yourdomain.com. Used in canonical URLs, sitemap and og:url. */
  SITE_URL?: string
  /** Google Search Console HTML-tag verification token (the content value only). */
  GOOGLE_SITE_VERIFICATION?: string
}

type Ctx = Context<{ Bindings: Env }>

const app = new Hono<{ Bindings: Env }>()

// Vite replaces this in the worker bundle; bun tests have no import.meta.env.
const DEV = (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true

const SESSION_COOKIE = 'cms_session'
const SESSION_TTL_SEC = 8 * 60 * 60

// The form owner's address stays in a secret, never in the page.
const notifyTo = (env: Env) => env.CONTACT_TO ?? 'contact.iqbalsaepul@gmail.com'

// Strip control characters (including CR and LF) so no input can inject a
// header or a log line. Messages may keep line breaks and tabs.
const clean = (value: unknown, max: number, multiline = false) => {
  if (typeof value !== 'string') return ''
  const stripped = value.replace(multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, '')
  return stripped.trim().slice(0, max)
}
const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

// ---------------------------------------------------------------- sessions

const enc = new TextEncoder()
const dec = new TextDecoder()

function toBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function hmacKey(token: string) {
  return crypto.subtle.importKey('raw', enc.encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

// Two secrets match only if their SHA-256 digests match, compared without an
// early exit. This keeps the check independent of the input length.
async function constantTimeEqual(a: string, b: string) {
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))])
  const x = new Uint8Array(ha)
  const y = new Uint8Array(hb)
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

// The session signing key. ADMIN_TOKEN is the legacy key; when the CMS runs
// on Supabase the session is signed with SESSION_SECRET (or the Supabase
// service role key as a last resort). All three must be stable secrets.
const sessionKey = (env: Env) => env.ADMIN_TOKEN ?? env.SESSION_SECRET ?? env.SUPABASE_SERVICE_ROLE_KEY ?? ''

// A session is `<payload>.<signature>`. The payload holds the expiry time and
// the signature is HMAC-SHA256 with the session key. Rotating the
// password invalidates every open session, and the browser never sees a copy
// of the password after sign-in.
async function createSession(token: string) {
  const payload = toBase64Url(enc.encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC })))
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(token), enc.encode(payload)))
  return `${payload}.${toBase64Url(signature)}`
}

async function verifySession(token: string, value: string | undefined) {
  if (!value) return false
  const [payload, signature] = value.split('.')
  if (!payload || !signature) return false
  try {
    const valid = await crypto.subtle.verify('HMAC', await hmacKey(token), fromBase64Url(signature), enc.encode(payload))
    if (!valid) return false
    const data = JSON.parse(dec.decode(fromBase64Url(payload))) as { exp?: unknown }
    return typeof data.exp === 'number' && data.exp > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}

async function isAuthed(c: Ctx) {
  const env = c.env ?? ({} as Env)
  const token = sessionKey(env)
  if (!token) return false
  return verifySession(token, getCookie(c, SESSION_COOKIE))
}

function cookieOptions(c: Ctx) {
  return {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Strict' as const,
    path: '/',
  }
}

// A browser request that carries a foreign Origin is refused on state-changing
// routes. Requests without an Origin (curl, server-to-server) pass this check;
// they still need a valid session cookie. `Sec-Fetch-Site: same-origin` is set
// by the browser itself and cannot be forged by a page, so it also covers a
// preview proxy whose public host differs from the internal request URL.
function fromSameOrigin(c: Ctx) {
  const origin = c.req.header('origin')
  if (!origin) return true
  if (c.req.header('sec-fetch-site') === 'same-origin') return true
  const allowed = new Set<string>([new URL(c.req.url).origin])
  for (const host of [c.req.header('host'), c.req.header('x-forwarded-host')?.split(',')[0]?.trim()]) {
    if (!host) continue
    allowed.add(`https://${host}`)
    allowed.add(`http://${host}`)
  }
  return allowed.has(origin)
}

// ---------------------------------------------------------------- rate limits

// Counters live in the ContentStore Durable Object so every Worker isolate
// shares them. If storage is missing (unit tests, preview) the limiter is a
// no-op rather than a lockout.
async function rateLimit(c: Ctx, bucket: string, limit: number, windowSec: number) {
  const env = c.env ?? ({} as Env)
  if (!env.CONTENT) return { allowed: true, retryAfter: 0 }
  const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
  try {
    const response = await contentStore(env).fetch('https://content/ratelimit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: `${bucket}:${ip}`, limit, windowSec }),
    })
    const data = (await response.json()) as { allowed?: boolean; retryAfter?: number }
    return { allowed: data.allowed !== false, retryAfter: Math.max(1, data.retryAfter ?? windowSec) }
  } catch {
    return { allowed: true, retryAfter: 0 }
  }
}

const tooMany = (c: Ctx, retryAfter: number, message: string) => {
  c.header('Retry-After', String(retryAfter))
  return c.json({ error: message }, 429)
}

// ---------------------------------------------------------------- security headers

function securityHeaders(url: string) {
  const headers: Record<string, string> = {
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'cross-origin-opener-policy': 'same-origin',
    'cross-origin-resource-policy': 'same-origin',
    'x-permitted-cross-domain-policies': 'none',
  }
  if (new URL(url).protocol === 'https:') headers['strict-transport-security'] = 'max-age=31536000; includeSubDomains'
  headers['content-security-policy'] = [
    "default-src 'self'",
    // Vite's dev client injects an inline refresh preamble; production builds
    // load only same-origin module scripts.
    `script-src 'self'${DEV ? " 'unsafe-inline'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${DEV ? ' ws: wss:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
  return headers
}

// Send an email via Resend when the key is set (contact form or OTP).
const sendResendEmail = async (
  env: Env,
  to: string,
  subject: string,
  text: string,
): Promise<boolean> => {
  const key = env.RESEND_API_KEY
  if (!key) return false
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM ?? 'Portfolio contact <onboarding@resend.dev>',
      to: [to],
      subject,
      text,
    }),
  })
  return response.ok
}

app.use('*', async (c, next) => {
  await next()
  const headers = securityHeaders(c.req.url)
  const pathname = new URL(c.req.url).pathname
  // Admin screens and the API must never appear in search results.
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/')) {
    headers['x-robots-tag'] = 'noindex, nofollow'
  }
  try {
    for (const [name, value] of Object.entries(headers)) c.res.headers.set(name, value)
  } catch {
    // Asset responses can have immutable headers; copy them into a new one.
    const merged = new Headers(c.res.headers)
    for (const [name, value] of Object.entries(headers)) merged.set(name, value)
    c.res = new Response(c.res.body, { status: c.res.status, statusText: c.res.statusText, headers: merged })
  }
})

// ---------------------------------------------------------------- admin gate

// No admin HTML is served without a session cookie. The login page is the one
// exception. The API checks the cookie again on every publish.
app.use('/admin', async (c, next) => {
  if (await isAuthed(c)) return next()
  return c.redirect('/admin/login', 302)
})
app.use('/admin/*', async (c: Ctx, next: Next) => {
  if (new URL(c.req.url).pathname === '/admin/login') return next()
  if (await isAuthed(c)) return next()
  return c.redirect('/admin/login', 302)
})

// ---------------------------------------------------------------- contact CORS

// The downloadable single-file page opens from disk, so it posts here from a
// "null" origin. Local previews and any origin named in ALLOWED_ORIGIN are
// allowed too. Everything else is refused.
const allowedOrigin = (origin: string, requestOrigin: string, extra: string | undefined) =>
  origin === 'null' ||
  origin === requestOrigin ||
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
  (extra ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .includes(origin)

app.use(
  '/api/contact',
  cors({
    origin: (origin, c) => (origin && allowedOrigin(origin, new URL(c.req.url).origin, c.env?.ALLOWED_ORIGIN) ? origin : undefined),
    allowMethods: ['POST', 'OPTIONS'],
    allowHeaders: ['content-type'],
    maxAge: 86400,
  }),
)

// ---------------------------------------------------------------- auth routes

app.post('/api/auth/login', async (c) => {
  const limited = await rateLimit(c, 'login', 10, 15 * 60)
  if (!limited.allowed) return tooMany(c, limited.retryAfter, 'Too many attempts. Try again in a few minutes.')

  const env = c.env ?? ({} as Env)
  if (!fromSameOrigin(c)) return c.json({ error: 'Request refused.' }, 403)

  // Legacy token login (ADMIN_TOKEN is set).
  if (env.ADMIN_TOKEN) {
    const body = await c.req.json<{ token?: unknown }>().catch(() => null)
    const token = typeof body?.token === 'string' ? body.token.slice(0, 512) : ''
    if (!token || !(await constantTimeEqual(token, env.ADMIN_TOKEN))) return c.json({ error: 'That password is not correct.' }, 401)
    setCookie(c, SESSION_COOKIE, await createSession(env.ADMIN_TOKEN), { ...cookieOptions(c), maxAge: SESSION_TTL_SEC })
    return c.json({ ok: true })
  }

  // Supabase admin login by email + password.
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const body = await c.req.json<{ email?: string; password?: string }>().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    if (!email || !password) return c.json({ error: 'Email and password are required.' }, 400)

    const admin = await supabaseGetAdminByEmail(env, email)
    if (!admin) return c.json({ error: 'No admin account found for that email.' }, 404)
    const pwOk = await verifyPassword(password, admin.password_hash)
    if (!pwOk) return c.json({ error: 'That password is not correct.' }, 401)

    const mustChangePassword = admin.must_change_password
    const token = sessionKey(env)
    if (!token) return c.json({ error: 'Session key not configured.' }, 500)
    setCookie(c, SESSION_COOKIE, await createSession(token), { ...cookieOptions(c), maxAge: SESSION_TTL_SEC })
    return c.json({ ok: true, mustChangePassword })
  }

  // Neither ADMIN_TOKEN nor Supabase is configured.
  return c.json({ error: 'Admin login is not set up yet.' }, 503)
})

app.post('/api/auth/logout', (c) => {
  if (!fromSameOrigin(c)) return c.json({ error: 'Request refused.' }, 403)
  deleteCookie(c, SESSION_COOKIE, cookieOptions(c))
  return c.json({ ok: true })
})

app.get('/api/auth/session', async (c) => c.json({ authenticated: await isAuthed(c) }))

// ---------------------------------------------------------------- auth setup

// Creates a random CMS admin password in Supabase and shows it once. Only runs
// when ADMIN_TOKEN is not set.
app.post('/api/auth/setup', async (c) => {
  const env = c.env ?? ({} as Env)
  if (env.ADMIN_TOKEN) return c.json({ ok: true, message: 'Already configured with ADMIN_TOKEN.' })
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return c.json({ error: 'Supabase is not configured.' }, 503)

  const body = await c.req.json<{ email?: unknown }>().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Enter a valid admin email address.' }, 400)

  const existing = await supabaseGetAdmin(env)
  if (existing) return c.json({ ok: true, email: existing.email, message: 'Admin account already exists.' })

  const password = randomToken(24)
  const passwordHash = await hashPassword(password)
  const created = await supabaseCreateAdmin(env, email, passwordHash)
  if (!created) return c.json({ error: 'Could not create admin account.' }, 502)

  await sendResendEmail(env, email, 'Your CMS setup password', `Your random CMS login password is: ${password}
Change it at your first login.`)
  return c.json({ ok: true, email, password, mustChangePassword: true })
})

// Change the CMS password after first login (or any time with a session).
app.post('/api/auth/change-password', async (c) => {
  if (!(await isAuthed(c))) return c.json({ error: 'Sign in at /admin/login to change the password.' }, 401)

  const env = c.env ?? ({} as Env)
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return c.json({ error: 'Supabase is not configured.' }, 503)

  const body = await c.req.json<{ newPassword?: unknown }>().catch(() => null)
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''
  if (newPassword.length < 8) return c.json({ error: 'Password must be at least 8 characters.' }, 400)

  const admin = await supabaseGetAdmin(env)
  if (!admin) return c.json({ error: 'No admin account found.' }, 404)

  const passwordHash = await hashPassword(newPassword)
  const updated = await supabaseUpdateAdmin(env, admin.id, {
    password_hash: passwordHash,
    must_change_password: false,
  })
  if (!updated) return c.json({ error: 'Could not change the password.' }, 502)

  return c.json({ ok: true })
})

// Request a one‑time code sent to the admin email address.
app.post('/api/auth/otp-send', async (c) => {
  const limited = await rateLimit(c, 'otp', 5, 15 * 60)
  if (!limited.allowed) return tooMany(c, limited.retryAfter, 'Too many codes requested. Try again later.')

  const env = c.env ?? ({} as Env)
  const body = await c.req.json<{ email?: unknown }>().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!email) return c.json({ error: 'Email is required.' }, 400)

  const admin = await supabaseGetAdminByEmail(env, email)
  if (!admin) return c.json({ error: 'No admin account found for that email.' }, 404)

  const code = await supabaseSetOtp(env, admin.id)
  await sendResendEmail(env, admin.email, 'Your CMS sign‑in code', `Your sign‑in code is: ${code}
It expires in 5 minutes.`)
  return c.json({ ok: true })
})

// Verify a one‑time code and sign in.
app.post('/api/auth/otp-verify', async (c) => {
  const env = c.env ?? ({} as Env)
  const body = await c.req.json<{ email?: unknown; code?: unknown }>().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  const code = typeof body?.code === 'string' ? body.code : ''
  if (!email || !code) return c.json({ error: 'Email and code are required.' }, 400)

  const admin = await supabaseGetAdminByEmail(env, email)
  if (!admin || !admin.otp_code || !admin.otp_expires) return c.json({ error: 'No pending code for that email.' }, 404)
  if (new Date(admin.otp_expires).getTime() < Date.now()) return c.json({ error: 'The code has expired. Request a new one.' }, 400)
  const codeOk = await constantTimeEqual(code, admin.otp_code)
  if (!codeOk) return c.json({ error: 'That code is not correct.' }, 401)

  await supabaseClearOtp(env, admin.id)

  const token = sessionKey(env)
  if (!token) return c.json({ error: 'Session key not configured.' }, 500)
  setCookie(c, SESSION_COOKIE, await createSession(token), { ...cookieOptions(c), maxAge: SESSION_TTL_SEC })
  return c.json({ ok: true, mustChangePassword: admin.must_change_password })
})

// ---------------------------------------------------------------- public routes

app.get('/api/health', (c) => c.json({ ok: true }))

app.post(
  '/api/contact',
  bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }),
  async (c) => {
    const limited = await rateLimit(c, 'contact', 5, 10 * 60)
    if (!limited.allowed) return tooMany(c, limited.retryAfter, 'Too many messages from this address. Try again later.')

    const body = await c.req.json<{ name?: unknown; email?: unknown; message?: unknown; company?: unknown }>().catch(() => null)
    const name = clean(body?.name, 120)
    const email = clean(body?.email, 160)
    const message = clean(body?.message, 3000, true)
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
  },
)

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

app.put(
  '/api/content',
  bodyLimit({ maxSize: 512 * 1024, onError: (c) => c.json({ error: 'Content is too large to publish.' }, 413) }),
  async (c) => {
    const env = c.env ?? ({} as Env)
    if (!env.ADMIN_TOKEN) return c.json({ error: 'ADMIN_TOKEN is not set on the Worker yet.' }, 503)
    if (!fromSameOrigin(c)) return c.json({ error: 'Request refused.' }, 403)
    if (!(await isAuthed(c))) return c.json({ error: 'Sign in at /admin/login to publish.' }, 401)
    if (!env.CONTENT) return c.json({ error: 'Content storage is not configured.' }, 503)

    const limited = await rateLimit(c, 'publish', 30, 10 * 60)
    if (!limited.allowed) return tooMany(c, limited.retryAfter, 'Too many publishes in a short time. Wait a few minutes.')

    const body = await c.req.text()
    try {
      const parsed = JSON.parse(body) as { content?: unknown; theme?: unknown }
      if (!parsed || typeof parsed !== 'object' || !parsed.content || !parsed.theme) throw new Error('shape')
    } catch {
      return c.json({ error: 'Content must be a JSON document with content and theme.' }, 400)
    }

    const response = await contentStore(env).fetch('https://content/', { method: 'PUT', body, headers: { 'content-type': 'application/json' } })
    return new Response(response.body, { status: response.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
  },
)

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

// ---------------------------------------------------------------- SEO files

// The public origin for canonical tags and sitemaps. SITE_URL wins; without it
// the request origin is used (fine for previews and local development).
const publicOrigin = (c: Ctx) => normalizeOrigin(c.env?.SITE_URL) || new URL(c.req.url).origin

function normalizeContent(saved: unknown): Content {
  if (!saved || typeof saved !== 'object') return defaultContent
  const src = saved as Partial<Content>
  return {
    ...defaultContent,
    ...src,
    site: { ...defaultContent.site, ...src.site },
    hero: { ...defaultContent.hero, ...src.hero },
    about: { ...defaultContent.about, ...src.about },
    contact: { ...defaultContent.contact, ...src.contact },
    sections: Array.isArray(src.sections) ? src.sections : defaultContent.sections,
    projects: Array.isArray(src.projects) ? src.projects : defaultContent.projects,
    companies: Array.isArray(src.companies) ? src.companies : defaultContent.companies,
    experience: Array.isArray(src.experience) ? src.experience : defaultContent.experience,
    education: Array.isArray(src.education) ? src.education : defaultContent.education,
    certifications: Array.isArray(src.certifications) ? src.certifications : defaultContent.certifications,
    honors: Array.isArray(src.honors) ? src.honors : defaultContent.honors,
    skills: Array.isArray(src.skills) ? src.skills : defaultContent.skills,
    languages: Array.isArray(src.languages) ? src.languages : defaultContent.languages,
    volunteering: Array.isArray(src.volunteering) ? src.volunteering : defaultContent.volunteering,
    recommendations: Array.isArray(src.recommendations) ? src.recommendations : defaultContent.recommendations,
  }
}

async function loadContent(env: Env): Promise<Content> {
  // Prefer Supabase when it is configured (production CMS). Fall back to the
  // Durable Object store, which remains the default for local and preview.
  if (env?.SUPABASE_URL && env?.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const content = await supabaseGetContent(env)
      if (content && typeof content === 'object') return normalizeContent(content)
    } catch {
      // Fall through to the Durable Object store.
    }
  }
  if (!env?.CONTENT) return defaultContent
  try {
    const response = await contentStore(env).fetch('https://content/')
    if (!response.ok) return defaultContent
    const data = (await response.json()) as { content?: Partial<Content> }
    return normalizeContent(data?.content)
  } catch {
    return defaultContent
  }
}

const textFile = (body: string, cache = 'public, max-age=3600') =>
  new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': cache } })

app.get('/robots.txt', (c) => textFile(robotsTxt(publicOrigin(c)), 'public, max-age=3600'))

app.get('/sitemap.xml', async (c) => {
  const content = await loadContent(c.env ?? ({} as Env))
  return new Response(sitemapXml(publicOrigin(c), content), {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' },
  })
})

app.get('/llms.txt', async (c) => {
  const content = await loadContent(c.env ?? ({} as Env))
  return textFile(llmsTxt(publicOrigin(c), content), 'public, max-age=300')
})

app.get('/llms-full.txt', async (c) => {
  const content = await loadContent(c.env ?? ({} as Env))
  return textFile(llmsFullTxt(publicOrigin(c), content), 'public, max-age=300')
})

// ---------------------------------------------------------------- documents

function injectSeo(html: string, head: string, snapshot: string) {
  let output = html
  if (/<!--seo:start-->[\s\S]*?<!--seo:end-->/.test(output)) {
    output = output.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => `<!--seo:start-->\n    ${head}\n    <!--seo:end-->`)
  } else if (output.includes('</head>')) {
    output = output.replace('</head>', () => `    ${head}\n  </head>`)
  }
  if (snapshot) {
    if (output.includes('<div id="root"></div>')) output = output.replace('<div id="root"></div>', () => `<div id="root">${snapshot}</div>`)
    else output = output.replace(/<div id="root">\s*<\/div>/, () => `<div id="root">${snapshot}</div>`)
  }
  return output
}

async function serveDocument(c: Ctx, path: string) {
  const env = c.env ?? ({} as Env)
  const content = await loadContent(env)
  const route = resolveRoute(path, content)
  const seo = buildSeo({ origin: publicOrigin(c), path, content })
  const asset = await env.ASSETS.fetch(c.req.raw)
  let html = await asset.text()
  const isPrivate = route.kind === 'admin' || route.kind === 'adminLogin'
  // A missing page gets a real 404 status, not a 200 soft 404.
  const status = route.kind === 'notFound' || asset.status === 404 ? 404 : 200
  html = injectSeo(html, renderHead(seo, { verification: env.GOOGLE_SITE_VERIFICATION }), isPublicRoute(route) ? renderSnapshot(route, content) : '')
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      ...(isPrivate || route.kind === 'notFound' ? { 'x-robots-tag': isPrivate ? 'noindex, nofollow' : 'noindex, follow' } : {}),
    },
  })
}

app.get('/index.html', (c) => c.redirect('/', 301))

app.all('*', async (c) => {
  const url = new URL(c.req.url)
  const path = normalizePath(url.pathname)
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') return c.env.ASSETS.fetch(c.req.raw)
  // One URL per page: trailing slashes on public pages redirect to the clean path.
  if (url.pathname !== '/' && /\/$/.test(url.pathname) && !url.pathname.startsWith('/admin')) return c.redirect(path, 301)
  // Static files (scripts, styles, images, icons) go straight to the asset store.
  // Vite's dev modules and virtual paths must pass through too, or the app
  // cannot load in development.
  if (
    path.startsWith('/assets/') ||
    path.startsWith('/@') ||
    path.startsWith('/src/') ||
    path.startsWith('/node_modules/') ||
    path.startsWith('/__') ||
    /\.[a-z0-9]+$/i.test(path)
  ) {
    return c.env.ASSETS.fetch(c.req.raw)
  }
  return serveDocument(c, path)
})

export default app

// The document store. `storage` is the SQLite-backed key-value API that ships
// with Durable Objects, so one JSON document is enough for the whole site.
// It also keeps the short-lived rate-limit counters.
export class ContentStore {
  constructor(private readonly state: DurableObjectState) {}

  async fetch(request: Request) {
    const path = new URL(request.url).pathname

    if (path === '/ratelimit' && request.method === 'POST') {
      const body = (await request.json<{ key?: unknown; limit?: unknown; windowSec?: unknown }>().catch(() => null)) ?? {}
      const key = typeof body.key === 'string' ? body.key.slice(0, 200) : ''
      const limit = typeof body.limit === 'number' && body.limit > 0 ? Math.floor(body.limit) : 10
      const windowSec = typeof body.windowSec === 'number' && body.windowSec > 0 ? Math.floor(body.windowSec) : 600
      if (!key) return Response.json({ error: 'Missing key.' }, { status: 400 })
      const now = Date.now()
      const stored = await this.state.storage.get<{ count: number; resetAt: number }>(`rl:${key}`)
      const record = stored && stored.resetAt > now ? stored : { count: 0, resetAt: now + windowSec * 1000 }
      record.count += 1
      // A stale record is replaced on the next hit, so one key per bucket and
      // address is all the storage this uses.
      await this.state.storage.put(`rl:${key}`, record)
      return Response.json({ allowed: record.count <= limit, retryAfter: Math.max(1, Math.ceil((record.resetAt - now) / 1000)) })
    }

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
