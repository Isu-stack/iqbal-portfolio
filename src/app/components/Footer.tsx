import { ArrowUpRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { useCms } from '../../cms/context'
import { Lines, Magnetic, Reveal } from './motion'
import { useLocalTime } from './Nav'

export function Footer() {
  const { content } = useCms()
  const time = useLocalTime()
  const [form, setForm] = useState({ name: '', email: '', message: '', company: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    try {
      const response = await fetch(import.meta.env.VITE_CONTACT_ENDPOINT ?? '/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) })
      const body = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(body.error ?? 'Could not submit. Try again.')
      setState('done')
    } catch (error) {
      setState('error')
      setError(error instanceof Error ? error.message : 'Could not submit. Try again.')
    }
  }

  const field = 'h-14 w-full rounded-[var(--radius-control)] border border-line-strong bg-transparent px-5 text-[15px] placeholder:text-faint transition-colors focus:border-fg focus:outline-none'

  return (
    <footer id="contact" className="mt-28 border-t border-line sm:mt-40">
      <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
          <div>
            <Lines as="h2" className="font-display text-[clamp(42px,8vw,112px)]" lines={[content.contact.heading]} />
            <Reveal delay={0.2} className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Magnetic>
                <Link to="/#contact-form" className="inline-flex h-14 items-center gap-2 rounded-[var(--radius-control)] bg-fg px-7 text-[15px] font-medium text-bg transition-opacity hover:opacity-85">
                  Start a conversation <ArrowUpRight className="size-4" />
                </Link>
              </Magnetic>
              <p className="text-[14px] text-muted">{content.site.available ? content.site.availabilityNote : 'Not available at the moment'}</p>
            </Reveal>
          </div>

          <Reveal delay={0.15}>
            {state === 'done' ? (
              <div className="flex h-full min-h-[320px] flex-col justify-center rounded-[var(--radius-card)] bg-surface-2/60 p-8">
                <p className="font-display text-[34px]">Thank you</p>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{content.contact.success}</p>
              </div>
            ) : (
              <form id="contact-form" onSubmit={submit} className="scroll-mt-24 flex flex-col gap-3">
                <p className="text-[13px] text-muted">{content.contact.note}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required placeholder="Your name" aria-label="Your name" className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <input required type="email" placeholder="Email" aria-label="Email" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                <textarea
                  required
                  placeholder="A few words about the role or project"
                  aria-label="Message"
                  className={`${field} h-auto min-h-[140px] resize-none py-4`}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
                <button type="submit" disabled={state === 'sending'} className="h-14 rounded-[var(--radius-control)] border border-fg text-[15px] font-medium transition-colors hover:bg-fg hover:text-bg disabled:opacity-50">
                  {state === 'sending' ? 'Sending...' : 'Send message'}
                </button>
                {state === 'error' && <p className="text-[13px] text-accent">{error}</p>}
              </form>
            )}
          </Reveal>
        </div>

        <div className="mt-24 grid gap-8 border-t border-line pt-8 text-[13.5px] sm:grid-cols-3">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {content.site.socials.map((social) => (
              <li key={social.label}>
                <a href={social.href} className="link-draw text-muted transition-colors hover:text-fg">
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-faint sm:text-center">
            {content.site.location}, {time}
          </p>
          <p className="text-faint sm:text-right">
            © {new Date().getFullYear()} {content.site.name} ·{' '}
            <Link to="/admin" className="link-draw hover:text-fg">
              Edit
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
