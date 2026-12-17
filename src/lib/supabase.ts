import type { Content } from '../data/types'

export type SupabaseEnv = {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  SUPABASE_ANON_KEY?: string
}

function enc(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function toB64(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += String.fromCharCode(b)
  return btoa(out)
}

function fromB64(text: string): Uint8Array {
  const bin = atob(text)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as unknown as ArrayBuffer))
}

// Password hash format: `<base64-salt>:<base64-hash>` (8-byte random salt).
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(8))
  const pw = enc(password)
  const bytes = new Uint8Array(salt.length + pw.length)
  bytes.set(salt)
  bytes.set(pw, salt.length)
  return `${toB64(salt)}:${toB64(await sha256(bytes))}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltB64, hashB64] = stored.split(':')
  if (!saltB64 || !hashB64) return false
  const salt = fromB64(saltB64)
  const pw = enc(password)
  const bytes = new Uint8Array(salt.length + pw.length)
  bytes.set(salt)
  bytes.set(pw, salt.length)
  const expected = toB64(await sha256(bytes))
  // Constant-time compare.
  let diff = 0
  const len = Math.min(expected.length, hashB64.length)
  for (let i = 0; i < len; i++) diff |= expected.charCodeAt(i) ^ hashB64.charCodeAt(i)
  return diff === 0 && expected.length === hashB64.length
}

function supabaseHeaders(env: SupabaseEnv, extra?: Record<string, string>) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  return {
    apikey: key,
    authorization: `Bearer ${key}`,
    'content-type': 'application/json',
    prefer: 'return=representation',
    ...extra,
  } as Record<string, string>
}

async function supabaseFetch<T>(
  env: SupabaseEnv,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  table: string,
  query: string | undefined,
  body: unknown | undefined,
): Promise<T | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null
  const url = new URL(`${env.SUPABASE_URL}/rest/v1/${table}`)
  if (query) url.search = query
  const init: RequestInit = { method, headers: supabaseHeaders(env), cache: 'no-store' }
  if (body !== undefined) init.body = JSON.stringify(body)
  try {
    const res = await fetch(url.toString(), init)
    if (!res.ok) return null
    const text = await res.text()
    if (!text) return null as unknown as T
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

export type AdminUser = {
  id: string
  email: string
  password_hash: string
  otp_code?: string | null
  otp_expires?: string | null
  must_change_password: boolean
  created_at?: string
}

export type ContentRecord = {
  content: unknown
  updated_at?: string
}

// ------------------- Content -------------------

export async function supabaseGetContent(env: SupabaseEnv): Promise<Content | null> {
  const row = await supabaseFetch<ContentRecord[]>(
    env,
    'GET',
    'cms_content',
    'id=eq.site&select=content,updated_at',
    undefined,
  )
  const rec = row?.[0]
  if (!rec || !rec.content) return null
  return rec.content as Content
}

export async function supabasePutContent(env: SupabaseEnv, content: unknown): Promise<boolean> {
  const row = await supabaseFetch<{ id: string }[]>(
    env,
    'PATCH',
    'cms_content',
    'id=eq.site',
    { content, updated_at: new Date().toISOString() },
  )
  return Boolean(row?.[0])
}

export async function supabaseCreateContent(env: SupabaseEnv, content: unknown): Promise<boolean> {
  const row = await supabaseFetch<{ id: string }[]>(
    env,
    'POST',
    'cms_content',
    undefined,
    { id: 'site', content, updated_at: new Date().toISOString() },
  )
  return Boolean(row?.[0])
}

// ------------------- Admin user -------------------

export async function supabaseGetAdmin(env: SupabaseEnv): Promise<AdminUser | null> {
  const row = await supabaseFetch<AdminUser[]>(env, 'GET', 'cms_users', 'limit=1', undefined)
  return row?.[0] ?? null
}

export async function supabaseGetAdminByEmail(env: SupabaseEnv, email: string): Promise<AdminUser | null> {
  const row = await supabaseFetch<AdminUser[]>(
    env,
    'GET',
    'cms_users',
    `email=eq.${encodeURIComponent(email)}&select=id,email,password_hash,otp_code,otp_expires,must_change_password`,
    undefined,
  )
  return row?.[0] ?? null
}

export async function supabaseCreateAdmin(
  env: SupabaseEnv,
  email: string,
  passwordHash: string,
  mustChangePassword = true,
): Promise<boolean> {
  const row = await supabaseFetch<{ id: string }[]>(
    env,
    'POST',
    'cms_users',
    undefined,
    { email, password_hash: passwordHash, must_change_password: mustChangePassword },
  )
  return Boolean(row?.[0])
}

export async function supabaseUpdateAdmin(
  env: SupabaseEnv,
  id: string,
  updates: Partial<{
    password_hash: string
    otp_code: string | null
    otp_expires: string | null
    must_change_password: boolean
  }>,
): Promise<boolean> {
  const row = await supabaseFetch<{ id: string }[]>(env, 'PATCH', 'cms_users', `id=eq.${id}`, updates)
  return Boolean(row?.[0])
}

// ------------------- OTP helpers -------------------

export async function supabaseSetOtp(env: SupabaseEnv, adminId: string): Promise<string> {
  let code = ''
  for (let i = 0; i < 6; i++) code += String(Math.floor(Math.random() * 10))
  const expires = new Date(Date.now() + 5 * 60 * 1000).toISOString()
  await supabaseUpdateAdmin(env, adminId, { otp_code: code, otp_expires: expires })
  return code
}

export async function supabaseClearOtp(env: SupabaseEnv, adminId: string): Promise<void> {
  await supabaseUpdateAdmin(env, adminId, { otp_code: null, otp_expires: null })
}

// ------------------- one-off tokens -------------------

export function randomToken(length = 24): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}
