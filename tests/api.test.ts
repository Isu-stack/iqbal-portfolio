import { expect, test } from 'bun:test'
import app from '../src/worker/index'

const routes = ['/api/contact']

test('malformed public form input is rejected with JSON rather than a server error', async () => {
  for (const route of routes) {
    for (const body of ['null', '[]', '{}', '{', '{"email": {}}']) {
      const response = await app.request(`https://example.test${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      expect(response.status).toBeGreaterThanOrEqual(400)
      expect(response.status).toBeLessThan(500)
      expect((await response.json()).error).toBeString()
    }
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

test('oversized requests and unknown API routes never fall through to HTML', async () => {
  const oversized = await app.request(`https://example.test${routes[0]}`, {
    method: 'POST',
    body: 'x'.repeat(20_000),
  })
  expect(oversized.status).toBe(413)
  const missing = await app.request('https://example.test/api/missing')
  expect(missing.status).toBe(404)
  expect((await missing.json()).error).toBeString()
})

test('a large publish is accepted when the token matches', async () => {
  let saved = 0
  const env = {
    ADMIN_TOKEN: 'secret',
    CONTENT: {
      idFromName: (name: string) => name,
      get: () => ({
        fetch: async (_url: string, init?: { body?: string }) => {
          saved = init?.body?.length ?? 0
          return Response.json({ ok: true })
        },
      }),
    },
  }
  const body = JSON.stringify({ content: { text: 'x'.repeat(60_000) }, theme: { preset: 'Paper' } })
  const response = await app.request('https://example.test/api/content', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-cms-token': 'secret' }, body }, env as never)
  expect(response.status).toBe(200)
  expect(saved).toBe(body.length)
})

test('content reads and writes stay JSON and refuse unauthenticated writes', async () => {
  const read = await app.request('https://example.test/api/content')
  expect(read.status).toBe(503)
  expect((await read.json()).error).toBeString()

  const write = await app.request('https://example.test/api/content', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'x-cms-token': 'wrong' },
    body: JSON.stringify({ content: {}, theme: {} }),
  })
  expect([401, 503]).toContain(write.status)
  expect((await write.json()).error).toBeString()
})
