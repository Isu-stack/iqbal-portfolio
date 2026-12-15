import { AnimatePresence, motion } from 'motion/react'
import { Menu, Moon, Palette, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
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

  const links = content.sections.filter((section) => section.visible).map((section) => ({
    to: section.id === 'work' ? '/#work' : `/#${section.id}`,
    label: section.label,
  }))

  const link = (to: string, label: string) => (
    <NavLink
      key={to}
      to={to}
      className={() => cx('link-draw whitespace-nowrap text-[13.5px] transition-colors', isActive(to, location.pathname) ? 'text-fg' : 'text-muted hover:text-fg')}
    >
      {label}
    </NavLink>
  )

  const paletteButton = (
    <div className="relative">
      <button
        type="button"
        aria-label="Change theme"
        aria-expanded={paletteOpen}
        onClick={() => setPaletteOpen((open) => !open)}
        className="grid size-8 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg"
      >
        <Palette className="size-3.5" />
      </button>
      {paletteOpen && (
        <div className="absolute right-0 top-10 z-50 w-52 rounded-[14px] border border-line bg-surface p-2 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.35)]">
          <p className="px-2 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.14em] text-faint">Theme</p>
          {themes.map((preset) => (
            <button
              key={preset.preset}
              type="button"
              onClick={() => {
                setTheme(structuredClone(preset))
                setPaletteOpen(false)
              }}
              className={cx('flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] hover:bg-surface-2', theme.preset === preset.preset ? 'text-fg' : 'text-muted')}
            >
              {preset.preset}
              <span className="flex gap-0.5">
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

  return (
    <>
    <header className={cx('fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]', hidden && '-translate-y-full')}>
      <div
        className={cx(
          'mx-auto flex items-center gap-4 px-5 sm:px-8',
          theme.nav === 'pill' ? 'mt-3 h-12 max-w-[1180px] rounded-full border border-line bg-bg/85 backdrop-blur-md sm:px-5' : 'h-16 max-w-[1400px]',
          theme.nav === 'centered' && 'justify-between',
        )}
      >
        <Link to="/" className={cx('whitespace-nowrap text-[14px] font-medium', theme.nav === 'centered' && 'order-2')}>
          {content.site.name}
        </Link>
        <nav className={cx('flex items-center gap-4 sm:gap-5', theme.nav === 'centered' ? 'order-1' : 'ml-auto')}>
          {link('/#work', 'Work')}
          <Link to="/about" className={cx('link-draw whitespace-nowrap text-[13.5px] transition-colors', location.pathname === '/about' ? 'text-fg' : 'text-muted hover:text-fg')}>
            About
          </Link>
          <span className="hidden items-center gap-5 lg:flex">
            {links
              .filter((item) => item.label !== 'Work' && item.label !== 'About')
              .slice(0, 3)
              .map((item) => link(item.to, item.label))}
          </span>
          <Link to="/#contact" className="link-draw hidden whitespace-nowrap text-[13.5px] text-muted transition-colors hover:text-fg sm:inline">
            Contact
          </Link>
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="grid size-8 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg sm:hidden"
          >
            <Menu className="size-3.5" />
          </button>
          {paletteButton}
          <button
            type="button"
            aria-label={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}
            onClick={() => setTheme(dark ? structuredClone(themes[0]) : structuredClone(themes[1]))}
            className="hidden size-8 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg sm:grid"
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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-md sm:hidden"
        >
          <div className="flex h-full flex-col px-6 pt-6">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-medium">{content.site.name}</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="grid size-9 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:border-fg hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <nav className="mt-12 flex flex-1 flex-col gap-6">
              {links.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="font-display text-[34px] transition-colors hover:text-accent"
                >
                  {item.label}
                </Link>
              ))}
              <Link to="/about" onClick={() => setMobileOpen(false)} className="font-display text-[34px] transition-colors hover:text-accent">About</Link>
              <Link to="/#contact" onClick={() => setMobileOpen(false)} className="font-display text-[34px] transition-colors hover:text-accent">Contact</Link>
            </nav>
            <p className="pb-8 text-[12px] text-faint">{content.site.location} · {time}</p>
          </div>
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
