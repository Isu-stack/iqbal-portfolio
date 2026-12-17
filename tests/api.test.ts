import { expect, test } from 'bun:test'
import app from '../src/worker/index'

// A stand-in for the ContentStore Durable Object: it answers content reads and
// writes, and can report that a rate limit was hit.
function fakeDeps(options: { limited?: boolean } = {}) {
  const state = { saved: 0 }
  const stub = {
    fetch: async (url: string, init?: { method?: string; body?: string }) => {
      const path = new URL(url).pathname
      if (path === '/ratelimit') return Response.json({ allowed: !options.limited, retryAfter: 60 })
      if (init?.method === 'PUT') {
        state.saved = init.body?.length ?? 0
        return Response.json({ ok: true })
      }
      return Response.json({ error: 'Nothing is published yet.' }, { status: 404 })
    },
  }
  const content = { idFromName: (name: string) => name, get: () => stub }
  const assets = { fetch: async () => new Response('<!doctype html><div id="root"></div>', { headers: { 'content-type': 'text/html' } }) }
  return { content, assets, state }
}

function makeEnv(extra: Record<string, unknown> = {}, options: { limited?: boolean } = {}) {
  const deps = fakeDeps(options)
  return {
    env: { ADMIN_TOKEN: 'secret-password', CONTENT: deps.content, ASSETS: deps.assets, ...extra } as never,
    state: deps.state,
  }
}

const cookieFrom = (response: Response) => (response.headers.get('set-cookie') ?? '').split(';')[0] ?? ''

async function login(env: unknown) {
  const response = await app.request('https://example.test/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: 'secret-password' }) }, env as never)
  return { response, cookie: cookieFrom(response) }
}

test('malformed public form input is rejected with JSON rather than a server error', async () => {
  for (const body of ['null', '[]', '{}', '{', '{"email": {}}']) {
    const response = await app.request('https://example.test/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(response.status).toBeLessThan(500)
    expect((await response.json()).error).toBeString()
  }
})

test('a valid message is refused with JSON when the email key is missing', async () => {
  const response = await app.request('https://example.test/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'a@b.co', message: 'A few words about a role.' }),
  })
  expect(response.status).toBe(503)
  expect((await response.json()).error).toBeString()
})

test('control characters in the email are stripped before validation', async () => {
  const response = await app.request('https://example.test/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'a@b.co\r\nBcc: evil@example.com', message: 'A few words about a role.' }),
  })
  expect(response.status).toBe(400)
  expect((await response.json()).error).toBe('Enter a valid email address.')
})

test('oversized requests and unknown API routes never fall through to HTML', async () => {
  const oversized = await app.request('https://example.test/api/contact', {
    method: 'POST',
    body: 'x'.repeat(20_000),
  })
  expect(oversized.status).toBe(413)
  const missing = await app.request('https://example.test/api/missing')
  expect(missing.status).toBe(404)
  expect((await missing.json()).error).toBeString()
})

test('login refuses a wrong password, and asks for setup when no password exists', async () => {
  const { env } = makeEnv()
  const wrong = await app.request('https://example.test/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: 'nope' }) }, env as never)
  expect(wrong.status).toBe(401)
  expect(wrong.headers.get('set-cookie')).toBeNull()

  const { env: bare } = makeEnv({ ADMIN_TOKEN: undefined })
  const unset = await app.request('https://example.test/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: 'secret-password' }) }, bare as never)
  expect(unset.status).toBe(503)
})

test('login sets an HttpOnly, Secure, SameSite=Strict session cookie that is not the password', async () => {
  const { env } = makeEnv()
  const { response, cookie } = await login(env)
  expect(response.status).toBe(200)
  const header = response.headers.get('set-cookie') ?? ''
  expect(header).toContain('HttpOnly')
  expect(header).toContain('Secure')
  expect(header).toContain('SameSite=Strict')
  expect(header).toContain('Path=/')
  expect(header).toContain('Max-Age=28800')
  expect(cookie.startsWith('cms_session=')).toBe(true)
  expect(cookie).not.toContain('secret-password')

  const session = await app.request('https://example.test/api/auth/session', { headers: { cookie } }, env as never)
  expect(await session.json()).toEqual({ authenticated: true })
  const anon = await app.request('https://example.test/api/auth/session', {}, env as never)
  expect(await anon.json()).toEqual({ authenticated: false })
  const forged = await app.request('https://example.test/api/auth/session', { headers: { cookie: 'cms_session=abc.def' } }, env as never)
  expect(await forged.json()).toEqual({ authenticated: false })
})

test('publish is refused without a valid session, and accepted with one', async () => {
  const { env, state } = makeEnv()
  const body = JSON.stringify({ content: { text: 'x'.repeat(60_000) }, theme: { preset: 'Paper' } })

  const anonymous = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json' }, body }, env as never)
  expect(anonymous.status).toBe(401)

  const forged = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', cookie: 'cms_session=abc.def' }, body }, env as never)
  expect(forged.status).toBe(401)

  const oldTokenHeader = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-cms-token': 'secret-password' }, body }, env as never)
  expect(oldTokenHeader.status).toBe(401)

  const { cookie } = await login(env)
  const foreign = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', cookie, origin: 'https://evil.example' }, body }, env as never)
  expect(foreign.status).toBe(403)

  const allowed = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', cookie, origin: 'https://example.test' }, body }, env as never)
  expect(allowed.status).toBe(200)
  expect(state.saved).toBe(body.length)

  const { env: bare } = makeEnv({ ADMIN_TOKEN: undefined })
  const unset = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', cookie }, body }, bare as never)
  expect(unset.status).toBe(503)
})

test('logout clears the session cookie', async () => {
  const { env } = makeEnv()
  const response = await app.request('https://example.test/api/auth/logout', { method: 'POST' }, env as never)
  expect(response.status).toBe(200)
  const header = response.headers.get('set-cookie') ?? ''
  expect(header).toContain('cms_session=')
  expect(header).toMatch(/Max-Age=0/i)
})

test('the admin page and its routes redirect to the login page without a session', async () => {
  const { env } = makeEnv()
  for (const path of ['/admin', '/admin/', '/admin/anything']) {
    const response = await app.request(`https://example.test${path}`, {}, env as never)
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('/admin/login')
  }
  const loginPage = await app.request('https://example.test/admin/login', {}, env as never)
  expect(loginPage.status).toBe(200)
  expect(await loginPage.text()).toContain('root')

  const { cookie } = await login(env)
  const admin = await app.request('https://example.test/admin', { headers: { cookie } }, env as never)
  expect(admin.status).toBe(200)
})

test('login, contact and publish are rate limited with 429 and Retry-After', async () => {
  const { env } = makeEnv({}, { limited: true })
  const loginAttempt = await app.request('https://example.test/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: 'secret-password' }) }, env as never)
  expect(loginAttempt.status).toBe(429)
  expect(loginAttempt.headers.get('retry-after')).toBeString()

  const contact = await app.request('https://example.test/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'A', email: 'a@b.co', message: 'A few words about a role.' }) }, env as never)
  expect(contact.status).toBe(429)

  const { cookie } = await login(makeEnv().env)
  const publish = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ content: {}, theme: {} }) }, env as never)
  expect(publish.status).toBe(429)
})

test('every response carries the security headers', async () => {
  const { env } = makeEnv()
  const api = await app.request('https://example.test/api/health', {}, env as never)
  expect(api.headers.get('x-content-type-options')).toBe('nosniff')
  expect(api.headers.get('x-frame-options')).toBe('DENY')
  expect(api.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
  expect(api.headers.get('strict-transport-security')).toContain('max-age=31536000')
  expect(api.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")

  const page = await app.request('https://example.test/', {}, env as never)
  expect(page.status).toBe(200)
  expect(page.headers.get('content-security-policy')).toContain("default-src 'self'")
})

test('contact CORS allows only the site, local previews, file pages and the configured origin', async () => {
  const { env } = makeEnv({ ALLOWED_ORIGIN: 'https://cv.example.com' })
  const preflight = (origin: string) => app.request('https://example.test/api/contact', { method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'POST' } }, env as never)
  expect((await preflight('https://evil.example')).headers.get('access-control-allow-origin')).toBeNull()
  expect((await preflight('https://some-random.workers.dev')).headers.get('access-control-allow-origin')).toBeNull()
  expect((await preflight('https://cv.example.com')).headers.get('access-control-allow-origin')).toBe('https://cv.example.com')
  expect((await preflight('http://localhost:5173')).headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
  expect((await preflight('null')).headers.get('access-control-allow-origin')).toBe('null')
  expect((await preflight('https://example.test')).headers.get('access-control-allow-origin')).toBe('https://example.test')
})
