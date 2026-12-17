import { ArrowUpRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { useCms } from '../../cms/context'
import { Lines, Magnetic, Reveal } from './motion'
import { useLocalTime } from './Nav'

const fieldBase =
  'h-13 w-full rounded-[var(--radius-control)] border border-line-strong bg-transparent px-4 text-[15px] placeholder:text-faint transition-colors focus:border-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

export function Footer() {
  const { content } = useCms()
  const time = useLocalTime()
  const [form, setForm] = useState({ name: '', email: '', message: '', company: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (state === 'sending') return
    setState('sending')
    setError('')
    try {
      const response = await fetch(import.meta.env.VITE_CONTACT_ENDPOINT ?? '/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(body.error ?? 'The message could not be sent. Check the fields and try again.')
      setState('done')
      setForm({ name: '', email: '', message: '', company: '' })
    } catch (error) {
      setState('error')
      setError(error instanceof Error ? error.message : 'The message could not be sent. Check the connection and try again.')
    }
  }

  function goToForm() {
    // After a sent message the form is hidden until "Send another message" is chosen.
    if (state === 'done') setState('idle')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.requestAnimationFrame(() => {
      document.getElementById('contact-form')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      window.setTimeout(() => document.getElementById('contact-name')?.focus({ preventScroll: true }), reduce ? 0 : 350)
    })
  }

  return (
    <footer id="contact" className="mt-28 scroll-mt-20 border-t border-line sm:mt-40">
      <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
          <div>
            <Lines as="h2" className="font-display text-[clamp(42px,8vw,112px)]" lines={[content.contact.heading]} />
            <Reveal delay={0.2} className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Magnetic>
                <button
                  type="button"
                  onClick={goToForm}
                  className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] bg-fg px-6 text-[15px] font-medium text-bg transition-opacity hover:opacity-85"
                >
                  {state === 'done' ? 'Send another message' : 'Start a conversation'} <ArrowUpRight className="size-4" aria-hidden />
                </button>
              </Magnetic>
              <p className="text-[14px] text-muted">{content.site.available ? content.site.availabilityNote : 'Not available at the moment'}</p>
            </Reveal>
          </div>

          <Reveal delay={0.15}>
            {state === 'done' ? (
              <div role="status" aria-live="polite" className="flex h-full min-h-[320px] flex-col justify-center rounded-[var(--radius-card)] bg-surface-2/60 p-8">
                <p className="font-display text-[34px]">Thank you</p>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{content.contact.success}</p>
              </div>
            ) : (
              <form id="contact-form" onSubmit={submit} aria-busy={state === 'sending'} className="scroll-mt-24 flex flex-col gap-4">
                <p className="text-[13px] leading-relaxed text-muted">{content.contact.note}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Name</span>
                    <input
                      id="contact-name"
                      name="name"
                      required
                      autoComplete="name"
                      maxLength={120}
                      placeholder="Your name"
                      className={fieldBase}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Email</span>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      spellCheck={false}
                      inputMode="email"
                      maxLength={160}
                      placeholder="you@example.com"
                      aria-describedby={state === 'error' ? 'contact-status' : undefined}
                      className={fieldBase}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </label>
                </div>
                <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                <label className="block">
                  <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Message</span>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    minLength={10}
                    maxLength={3000}
                    placeholder="A few words about the role or project…"
                    aria-describedby={state === 'error' ? 'contact-status' : undefined}
                    className={`${fieldBase} h-auto min-h-[132px] resize-y py-3.5 leading-relaxed`}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </label>
                <button
                  type="submit"
                  disabled={state === 'sending'}
                  className="h-12 rounded-[var(--radius-control)] border border-fg text-[15px] font-medium transition-colors hover:bg-fg hover:text-bg disabled:cursor-wait disabled:opacity-60"
                >
                  {state === 'sending' ? 'Sending…' : 'Send message'}
                </button>
                {state === 'error' && (
                  <p id="contact-status" role="alert" className="text-[13px] leading-relaxed text-accent">
                    {error}
                  </p>
                )}
              </form>
            )}
          </Reveal>
        </div>

        <div className="mt-24 grid gap-8 border-t border-line pt-8 text-[13.5px] sm:grid-cols-3">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {content.site.socials.map((social) => (
              <li key={social.label}>
                <a href={social.href} className="link-draw inline-flex min-h-6 items-center text-muted transition-colors hover:text-fg" target="_blank" rel="me noreferrer">
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-faint sm:text-center">
            {content.site.location}, {time}
          </p>
          <p className="text-faint sm:text-right">
            © {new Date().getFullYear()} {content.site.name}
          </p>
        </div>
      </div>
    </footer>
  )
}
