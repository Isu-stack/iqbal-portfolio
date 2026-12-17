import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'

import { CmsProvider } from '../cms/context'
import { BackToTop, ScrollProgress } from './components/ScrollProgress'
import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { About } from './pages/About'
import { Admin } from './pages/Admin'
import { AdminLogin } from './pages/AdminLogin'
import { Home } from './pages/Home'
import { Work } from './pages/Work'

function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      // The page may still be mounting, so keep looking for the target.
      let tries = 0
      const timer = window.setInterval(() => {
        const target = document.querySelector(hash)
        if (target || ++tries > 20) {
          window.clearInterval(timer)
          target?.scrollIntoView({ behavior: 'smooth' })
        }
      }, 50)
      return () => window.clearInterval(timer)
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

function Pages() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route index element={<Home />} />
          <Route path="work/:slug" element={<Work />} />
          <Route path="about" element={<About />} />
          <Route path="admin/login" element={<AdminLogin />} />
          <Route path="admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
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
        <Preloader />
        <ScrollProgress />
        <ScrollManager />
        <Nav />
        <Pages />
        <BackToTop />
      </Router>
    </CmsProvider>
  )
}
