import { AnimatePresence, motion } from 'motion/react'
import { Menu, Moon, Palette, Sun, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'

import { useCms } from '../../cms/context'
import { themes } from '../../data/themes'
import { cx } from '../lib/cx'

export function useLocalTime() {
  const { content } = useCms()
  const [time, setTime] = useState('')
  useEffect(() => {
    const tick = () => setTime(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: content.site.timezone }).format(new Date()))
    tick()
    const id = window.setInterval(tick, 15_000)
    return () => window.clearInterval(id)
  }, [content.site.timezone])
  return time
}

export function Nav() {
  const { content, theme, setTheme } = useCms()
  const time = useLocalTime()
  const location = useLocation()
  const [hidden, setHidden] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const paletteRef = useRef<HTMLDivElement>(null)
  const paletteButtonRef = useRef<HTMLButtonElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setHidden(y > last && y > 120)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu when the route changes.
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.hash])

  // Theme popover: close on outside click or Escape, and return focus to its button.
  useEffect(() => {
    if (!paletteOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!paletteRef.current?.contains(event.target as Node)) setPaletteOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaletteOpen(false)
        paletteButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [paletteOpen])

  const closeMobile = useCallback(() => {
    setMobileOpen(false)
    menuButtonRef.current?.focus()
  }, [])

  // Mobile menu: lock page scroll, close on Escape, trap Tab, restore focus on close.
  useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 30)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMobile()
        return
      }
      if (event.key !== 'Tab' || !menuRef.current) return
      const focusable = Array.from(menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter((el) => el.offsetParent !== null)
      if (focusable.length === 0) return
      const first = focusable[0]!
      const last = focusable[focusable.length - 1]!
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen, closeMobile])

  const links = content.sections.filter((section) => section.visible).map((section) => ({
    to: `/#${section.id}`,
    label: section.label,
  }))

  // Work and About are primary links; the section list adds the rest.
  const extraLinks = links.filter((item) => item.label !== 'Work' && item.label !== 'About')

  const link = (to: string, label: string) => (
    <NavLink
      key={to}
      to={to}
      className={() =>
        cx(
          'link-draw inline-flex h-11 min-w-11 items-center justify-center whitespace-nowrap text-[13.5px] transition-colors sm:h-auto sm:min-h-0 sm:min-w-0 sm:justify-start',
          isActive(to, location.pathname) ? 'text-fg' : 'text-muted hover:text-fg',
        )
      }
    >
      {label}
    </NavLink>
  )

  const paletteButton = (
    <div className="relative" ref={paletteRef}>
      <button
        ref={paletteButtonRef}
        type="button"
        aria-label="Change theme"
        aria-haspopup="true"
        aria-expanded={paletteOpen}
        aria-controls="theme-menu"
        onClick={() => setPaletteOpen((open) => !open)}
        className="grid size-11 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg sm:size-9"
      >
        <Palette className="size-4 sm:size-3.5" />
      </button>
      {paletteOpen && (
        <div id="theme-menu" role="group" aria-label="Theme presets" className="absolute right-0 top-13 z-50 w-56 rounded-[14px] border border-line bg-surface p-2 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.35)]">
          <p className="px-2 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.14em] text-muted">Theme</p>
          {themes.map((preset) => (
            <button
              key={preset.preset}
              type="button"
              aria-pressed={theme.preset === preset.preset}
              onClick={() => {
                setTheme(structuredClone(preset))
                setPaletteOpen(false)
                paletteButtonRef.current?.focus()
              }}
              className={cx('flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] transition-colors hover:bg-surface-2', theme.preset === preset.preset ? 'text-fg' : 'text-muted')}
            >
              {preset.preset}
              <span className="flex gap-0.5" aria-hidden>
                {[preset.palette.bg, preset.palette.fg, preset.palette.accent].map((color) => (
                  <span key={color} className="size-2.5 rounded-full border border-black/10" style={{ background: color }} />
                ))}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )

  const dark = isDarkTheme(theme.palette.bg)
  const headerHidden = hidden && !paletteOpen && !mobileOpen

  return (
    <>
      <header
        className={cx('fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]', headerHidden && '-translate-y-full')}
        onFocusCapture={() => setHidden(false)}
      >
        <div
          className={cx(
            'safe-inline mx-auto flex items-center gap-3 sm:gap-4',
            theme.nav === 'pill' ? 'mt-3 h-12 max-w-[1180px] rounded-full border border-line bg-bg/85 backdrop-blur-md' : 'h-16 max-w-[1400px]',
            theme.nav === 'centered' && 'justify-between',
          )}
        >
          <Link to="/" className={cx('inline-flex h-11 items-center whitespace-nowrap text-[14px] font-medium sm:h-auto', theme.nav === 'centered' && 'order-2')}>
            {content.site.name}
          </Link>
          <nav aria-label="Primary" className={cx('flex items-center gap-2 sm:gap-5', theme.nav === 'centered' ? 'order-1' : 'ml-auto')}>
            <span className="max-[389px]:hidden">{link('/#work', 'Work')}</span>
            <Link
              to="/about"
              aria-current={location.pathname === '/about' ? 'page' : undefined}
              className={cx(
                'link-draw inline-flex h-11 min-w-11 items-center justify-center whitespace-nowrap text-[13.5px] transition-colors max-[389px]:hidden sm:h-auto sm:min-h-0 sm:min-w-0 sm:justify-start',
                location.pathname === '/about' ? 'text-fg' : 'text-muted hover:text-fg',
              )}
            >
              About
            </Link>
            <span className="hidden items-center gap-5 lg:flex">
              {extraLinks.slice(0, 3).map((item) => link(item.to, item.label))}
            </span>
            <Link to="/#contact-form" className="link-draw hidden h-11 items-center whitespace-nowrap text-[13.5px] text-muted transition-colors hover:text-fg sm:inline-flex">
              Contact
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileOpen(true)}
              className="grid size-11 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg sm:hidden"
            >
              <Menu className="size-4" />
            </button>
            {paletteButton}
            <button
              type="button"
              aria-label={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}
              onClick={() => setTheme(dark ? structuredClone(themes[0]) : structuredClone(themes[1]))}
              className="hidden size-9 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg sm:grid"
            >
              {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </button>
            <span className={cx('hidden text-[12.5px] tabular-nums text-faint xl:inline', theme.nav === 'centered' && 'order-3')}>
              {content.site.location} {time}
            </span>
          </nav>
        </div>
      </header>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-menu"
            id="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="safe-menu fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-y-auto overscroll-contain bg-bg/95 px-6 backdrop-blur-md sm:hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-medium">{content.site.name}</span>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close menu"
                onClick={closeMobile}
                className="grid size-11 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <nav aria-label="Mobile" className="mt-10 flex flex-1 flex-col gap-5 overflow-y-auto pb-6">
              <Link to="/#work" onClick={closeMobile} className="font-display text-[34px] transition-colors hover:text-accent">
                Work
              </Link>
              <Link to="/about" onClick={closeMobile} className="font-display text-[34px] transition-colors hover:text-accent">
                About
              </Link>
              {extraLinks.map((item) => (
                <Link key={item.to} to={item.to} onClick={closeMobile} className="font-display text-[34px] transition-colors hover:text-accent">
                  {item.label}
                </Link>
              ))}
              <Link to="/#contact-form" onClick={closeMobile} className="font-display text-[34px] transition-colors hover:text-accent">
                Contact
              </Link>
            </nav>
            <p className="pb-2 text-[12px] text-faint">
              {content.site.location} · {time}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function isActive(to: string, pathname: string) {
  if (to.startsWith('/#')) return pathname === '/'
  return pathname.startsWith(to)
}

function isDarkTheme(bg: string) {
  const n = parseInt(bg.replace('#', ''), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.45
}
