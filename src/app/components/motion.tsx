import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { Fragment, useRef, useState, type ReactNode } from 'react'

import { cx } from '../lib/cx'

const ease = [0.22, 1, 0.36, 1] as const

/**
 * Lines of text that rise out of a mask, one after another. The wrapper is
 * what gets observed: a line translated out of its overflow-hidden mask has
 * no visible area, so observing the line itself would never fire.
 */
export function Lines({ lines, className, delay = 0, as: Tag = 'h1' }: { lines: ReactNode[]; className?: string; delay?: number; as?: 'h1' | 'h2' | 'p' }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -5% 0px' })
  const reduce = useReducedMotion()
  return (
    <Tag ref={ref} className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
            <motion.span
              className="block"
              initial={reduce ? false : { y: '110%' }}
              animate={reduce || inView ? { y: 0 } : { y: '110%' }}
              transition={{ duration: reduce ? 0 : 1, delay: reduce ? 0 : delay + i * 0.1, ease }}
            >
              {line}
            </motion.span>
          </span>
        </Fragment>
      ))}
    </Tag>
  )
}

export function Reveal({ children, delay = 0, className, y = 24 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : delay, ease }}
    >
      {children}
    </motion.div>
  )
}

/**
 * An image that drifts slightly slower than the page while it scrolls past.
 * If the source is empty or fails, the caller's own subject fallback is used.
 * The container always reserves its aspect ratio, so the layout does not shift.
 */
export function Parallax({
  src,
  alt,
  className,
  strength = 8,
  fallback,
  priority,
  width = 1600,
  height = 1000,
}: {
  src: string
  alt: string
  className?: string
  strength?: number
  fallback: string
  priority?: boolean
  width?: number
  height?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [`-${strength}%`, `${strength}%`])
  // Only the failed source is remembered, so a new cover gets a fresh try.
  const source = !src || failed === src ? fallback : src
  return (
    <div ref={ref} className={cx('image-frame relative', className)}>
      <motion.img
        src={source}
        alt={alt}
        width={width}
        height={height}
        style={reduce ? undefined : { y }}
        onError={() => setFailed(src)}
        className={cx('absolute inset-0 size-full scale-[1.12] object-cover', reduce && 'scale-100')}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </div>
  )
}

/** A button that leans toward the cursor. Disabled for touch and reduced motion. */
export function Magnetic({ children, className, strength = 0.3 }: { children: ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 })
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 })
  if (reduce) return <div className={cx('inline-block', className)}>{children}</div>
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={cx('inline-block', className)}
      onMouseMove={(e) => {
        const rect = ref.current?.getBoundingClientRect()
        if (!rect) return
        x.set((e.clientX - rect.left - rect.width / 2) * strength)
        y.set((e.clientY - rect.top - rect.height / 2) * strength)
      }}
      onMouseLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      {children}
    </motion.div>
  )
}
