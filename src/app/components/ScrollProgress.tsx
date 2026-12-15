import { motion, useScroll, useSpring } from 'motion/react'

// A thin progress bar at the top of the viewport that tracks scroll position.
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 26, mass: 0.4 })
  return (
    <motion.div
      aria-hidden
      style={{ scaleX, transformOrigin: 'left' }}
      className="fixed inset-x-0 top-0 z-[60] h-[2px] bg-accent"
    />
  )
}

// A floating button that appears after scrolling down and returns to top.
export function BackToTop() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      style={{ opacity: 0 }}
      animate={{ opacity: scrollYProgress.get() > 0.15 ? 1 : 0 }}
      transition={{ duration: 0.3 }}
      className="fixed bottom-6 right-6 z-40 grid size-11 place-items-center rounded-full border border-line bg-bg/90 text-fg shadow-[0_10px_40px_-10px_rgb(0_0_0/0.35)] backdrop-blur-md transition-colors hover:border-fg hover:bg-fg hover:text-bg"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path d="M7 12V2M2 7l5-5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.button>
  )
}