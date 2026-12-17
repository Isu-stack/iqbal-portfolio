import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router'

import { CmsProvider } from '../cms/context'
import { RouteSeo } from '../seo/RouteSeo'
import { BackToTop, ScrollProgress } from './components/ScrollProgress'
import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import { About } from './pages/About'
import { Admin } from './pages/Admin'
import { AdminLogin } from './pages/AdminLogin'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Work } from './pages/Work'

function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (hash) {
      // The page may still be mounting, so keep looking for the target.
      const id = decodeURIComponent(hash.slice(1))
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let tries = 0
      const timer = window.setInterval(() => {
        const target = document.getElementById(id)
        if (target || ++tries > 20) {
          window.clearInterval(timer)
          target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
          if (target && !target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1')
            target.focus({ preventScroll: true })
          }
        }
      }, 50)
      return () => window.clearInterval(timer)
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash, key])
  return null
}

function SkipLink() {
  return (
    <a
      href="#main-content"
      onClick={(event) => {
        event.preventDefault()
        const main = document.getElementById('main-content')
        if (!main) return
        main.focus({ preventScroll: true })
        main.scrollIntoView({ block: 'start' })
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-[10px] focus:bg-fg focus:px-4 focus:py-3 focus:text-[13px] focus:font-medium focus:text-bg"
    >
      Skip to main content
    </a>
  )
}

function Pages() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        id="main-content"
        tabIndex={-1}
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="outline-none"
      >
        <Routes location={location}>
          <Route index element={<Home />} />
          <Route path="work/:slug" element={<Work />} />
          <Route path="about" element={<About />} />
          <Route path="admin/login" element={<AdminLogin />} />
          <Route path="admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.main>
      {!isAdmin && <Footer />}
    </AnimatePresence>
  )
}

// The downloadable single file opens from disk, so it uses hash routing.
export function App({ router = 'browser' }: { router?: 'browser' | 'hash' }) {
  const Router = router === 'hash' ? HashRouter : BrowserRouter
  return (
    <CmsProvider>
      <Router>
        <RouteSeo hashRouter={router === 'hash'} />
        <ScrollProgress />
        <ScrollManager />
        <SkipLink />
        <Nav />
        <Pages />
        <BackToTop />
      </Router>
    </CmsProvider>
  )
}
