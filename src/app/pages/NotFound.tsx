import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'

import { useCms } from '../../cms/context'

export function NotFound() {
  const { content } = useCms()
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-[1400px] flex-col justify-center px-5 pt-28 sm:px-8 sm:pt-36">
      <p className="text-[12px] uppercase tracking-[0.18em] text-muted">Error 404</p>
      <h1 className="font-display mt-4 max-w-3xl text-balance text-[clamp(48px,9vw,120px)]">This page has moved on.</h1>
      <p className="mt-6 max-w-xl text-pretty text-[17px] leading-relaxed text-muted sm:text-[19px]">
        The address may be typed wrong, or the page is no longer here. Start again from the home page, or go straight to the work list.
      </p>
      <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Link to="/" className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] bg-fg px-6 text-[14px] font-medium text-bg transition-opacity hover:opacity-85">
          <ArrowLeft className="size-4" /> Back to home
        </Link>
        <Link to="/#work" className="link-draw inline-flex items-center gap-1.5 text-[14px] font-medium">
          See selected work <ArrowUpRight className="size-4" />
        </Link>
        <Link to="/about" className="link-draw inline-flex items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-fg">
          About {content.site.name}
        </Link>
      </div>
    </section>
  )
}
