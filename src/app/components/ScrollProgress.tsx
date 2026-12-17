import { motion, useScroll, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'

// A thin progress bar at the top of the viewport that tracks scroll position.
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 26, mass: 0.4 })
  return <motion.div aria-hidden style={{ scaleX, transformOrigin: 'left' }} className="fixed inset-x-0 top-0 z-[60] h-[2px] bg-accent" />
}

// A floating button that appears after scrolling down and returns to top.
// While hidden it is out of the tab order and ignores pointer events.
export function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
      }}
      className={`fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(1.5rem,env(safe-area-inset-right))] z-40 grid size-11 place-items-center rounded-full border border-line bg-bg/90 text-fg shadow-[0_10px_40px_-10px_rgb(0_0_0/0.35)] backdrop-blur-md transition-[opacity,transform,background-color,border-color,color] duration-300 hover:border-fg hover:bg-fg hover:text-bg ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
      }`}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path d="M7 12V2M2 7l5-5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
