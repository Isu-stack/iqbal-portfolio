import { ArrowLeft, Lock } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'

// Sign-in for the content studio. The password is checked by the Worker and
// exchanged for an HttpOnly session cookie; this page never stores it.
export function AdminLogin() {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetch('/api/auth/session', { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(async (res) => ((res.ok ? await res.json() : { authenticated: false }) as { authenticated?: boolean }))
      .then((data) => {
        if (!alive) return
        setAuthed(Boolean(data.authenticated))
        setChecking(false)
      })
      .catch(() => {
        if (alive) setChecking(false)
      })
    return () => {
      alive = false
    }
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: password }),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        setError(body.error ?? 'Sign in failed. Try again.')
        setBusy(false)
        return
      }
      setPassword('')
      navigate('/admin', { replace: true })
    } catch {
      setError('Could not reach the server. Check the connection.')
      setBusy(false)
    }
  }

  if (!checking && authed) return <Navigate to="/admin" replace />

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] items-center justify-center px-5 py-24 sm:px-8">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
          <ArrowLeft className="size-3.5" /> Back to the site
        </Link>
        <div className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-7 sm:p-9">
          <span className="grid size-11 place-items-center rounded-[12px] border border-line-strong text-muted">
            <Lock className="size-4" />
          </span>
          <h1 className="font-display mt-5 text-[34px] leading-tight sm:text-[40px]">Admin sign in</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">Enter the admin password to open the content studio. The session ends after 8 hours or when you sign out.</p>
          <form onSubmit={submit} className="mt-7 flex flex-col gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted">Password</span>
              <input
                type="password"
                required
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 w-full rounded-[var(--radius-control)] border border-line-strong bg-transparent px-4 text-[15px] outline-none transition-colors focus:border-fg"
              />
            </label>
            <button
              type="submit"
              disabled={busy || checking}
              className="mt-1 inline-flex h-12 items-center justify-center rounded-[var(--radius-control)] bg-fg text-[14px] font-medium text-bg transition-opacity hover:opacity-85 disabled:opacity-50"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            {error && (
              <p role="alert" className="text-[13px] text-accent">
                {error}
              </p>
            )}
          </form>
        </div>
        <p className="mt-4 text-center text-[12px] text-faint">Only the site owner has the password.</p>
      </div>
    </div>
  )
}
