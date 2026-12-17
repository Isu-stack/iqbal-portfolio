import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, Award, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'

import { useCms } from '../../cms/context'
import type { Section, Stat } from '../../data/types'
import { Lines, Magnetic, Parallax, Reveal } from '../components/motion'
import { Work } from '../components/WorkCard'
import { cx } from '../lib/cx'

const ease = [0.22, 1, 0.36, 1] as const

const sectionPad = {
  compact: 'pt-16 sm:pt-20',
  comfortable: 'pt-24 sm:pt-32',
  airy: 'pt-32 sm:pt-44',
} as const

export function Home() {
  const { content } = useCms()
  return (
    <>
      <Hero />
      <Marquee />
      {content.sections
        .filter((section) => section.visible)
        .map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
    </>
  )
}

function Hero() {
  const { content, theme } = useCms()
  const hero = content.hero
  const portrait = <Portrait className={cx(theme.hero === 'poster' ? 'absolute inset-0' : 'aspect-[3/4] w-full')} />

  if (theme.hero === 'poster') {
    return (
      <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden">
        <div className="absolute inset-0">
          <Parallax src={hero.portrait} fallback={hero.portraitFallback} alt={content.site.name} className="size-full" strength={4} priority />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--color-bg)_2%,rgb(0_0_0/0.25)_45%,rgb(0_0_0/0.45))]" />
        </div>
        <div className="relative mx-auto w-full max-w-[1400px] px-5 pb-12 pt-32 sm:px-8 sm:pb-16">
          <p className="text-[12px] uppercase tracking-[0.18em] text-bg/80">{hero.eyebrow}</p>
          <NameBlock lines={hero.headline} className="font-display mt-4 text-bg text-[clamp(56px,12vw,180px)]" />
          <p className="mt-6 max-w-xl text-pretty text-[17px] leading-relaxed text-bg/85 sm:text-[19px]">{hero.intro}</p>
        </div>
      </section>
    )
  }

  if (theme.hero === 'centered') {
    return (
      <section className="relative overflow-hidden">
        <HeroField />
        <div className="relative mx-auto max-w-[1400px] px-5 pb-10 pt-32 sm:px-8 sm:pt-44">
          <p className="text-center text-[12px] uppercase tracking-[0.18em] text-muted">{hero.eyebrow}</p>
          <NameBlock lines={hero.headline} className="font-display mx-auto mt-5 max-w-6xl text-center text-[clamp(56px,11vw,170px)]" />
          <p className="mx-auto mt-8 max-w-xl text-center text-pretty text-[17px] leading-relaxed text-muted sm:text-[19px]">{hero.intro}</p>
          <div className="mt-12 overflow-hidden rounded-image">{<Portrait className="aspect-[16/9] w-full" priority />}</div>
          <p className="mt-4 text-center text-[13px] text-faint">{hero.note}</p>
        </div>
      </section>
    )
  }

  if (theme.hero === 'editorial') {
    return (
      <section className="relative overflow-hidden">
        <HeroField />
        <div className="relative mx-auto grid max-w-[1400px] gap-10 px-5 pb-14 pt-28 sm:px-8 sm:pt-36 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-8">
            <div className="flex items-baseline justify-between border-b border-line pb-3 text-[12px] uppercase tracking-[0.16em] text-muted">
              <span>{hero.eyebrow}</span>
              <span>{content.site.location}</span>
            </div>
            <NameBlock lines={hero.headline} className="font-display mt-8 text-[clamp(56px,11vw,168px)]" />
            <p className="mt-10 max-w-xl text-pretty text-[18px] leading-relaxed text-muted sm:text-[20px]">{hero.intro}</p>
            <p className="mt-4 max-w-xl text-[13.5px] text-faint">{hero.note}</p>
          </div>
          <div className="lg:col-span-4 lg:pl-6">
            {portrait}
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[12px] text-muted">
              <span>{content.site.role}</span>
              <span className="tabular-nums">{new Date().getFullYear()}</span>
            </div>
          </div>
        </div>
      </section>
    )
  }

  // split: the default. Name on the left, portrait on the right.
  return (
    <section className="relative overflow-hidden">
      <HeroField />
      <div className="relative mx-auto grid max-w-[1400px] items-end gap-10 px-5 pb-12 pt-28 sm:px-8 sm:pt-36 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div>
          <p className="text-[12px] uppercase tracking-[0.18em] text-muted">{hero.eyebrow}</p>
          <NameBlock lines={hero.headline} className="font-display mt-5 text-[clamp(60px,12vw,190px)]" />
          <div className="mt-10 max-w-lg border-t border-line pt-5">
            <p className="text-pretty text-[17px] leading-relaxed text-muted sm:text-[19px]">{hero.intro}</p>
            <p className="mt-4 text-[13px] text-faint">{hero.note}</p>
          </div>
        </div>
        <div className="relative">
          {portrait}
          <span className="absolute -left-3 top-4 rounded-full bg-bg/90 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-muted backdrop-blur">
            {content.site.location}
          </span>
        </div>
      </div>
    </section>
  )
}

function Portrait({ className, priority }: { className?: string; priority?: boolean }) {
  const { content } = useCms()
  return <Parallax src={content.hero.portrait} fallback={content.hero.portraitFallback} alt={content.site.name} className={cx('rounded-image', className)} strength={5} priority={priority} />
}

function NameBlock({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <h1 className={className}>
      {lines.map((word, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
          <motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 0.2 + i * 0.12, ease }}>
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  )
}

function Marquee() {
  const { content } = useCms()
  const items = [...content.site.marquee, ...content.site.marquee]
  return (
    <div className="overflow-hidden border-y border-line py-5" aria-hidden>
      <ul className="font-display flex w-max animate-marquee items-center gap-10 whitespace-nowrap text-[26px] text-fg/70 sm:text-[34px]">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-10">
            {item}
            <span className="round size-2 rounded-full bg-accent" />
          </li>
        ))}
      </ul>
    </div>
  )
}

function SectionBlock({ section }: { section: Section }) {
  const { theme } = useCms()
  const kind = section.kind ?? section.id
  return (
    <section id={section.id} className={cx('mx-auto max-w-[1400px] scroll-mt-20 px-5 sm:px-8', sectionPad[theme.density])}>
      {kind === 'work' && <WorkSection section={section} />}
      {kind === 'about' && <AboutSection />}
      {kind === 'services' && <ServicesSection section={section} />}
      {kind === 'credentials' && <CredentialsSection section={section} />}
      {kind === 'experience' && <ExperienceSection section={section} />}
      {kind === 'custom' && <CustomSection section={section} />}
    </section>
  )
}

// A free-text section added from the CMS: heading, kicker and paragraphs.
function CustomSection({ section }: { section: Section }) {
  return (
    <>
      <SectionHead section={section} />
      <Reveal className="mt-8 flex max-w-2xl flex-col gap-4 text-pretty text-[16.5px] leading-relaxed text-muted">
        {(section.body ?? [])
          .filter((paragraph) => paragraph.trim())
          .map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
      </Reveal>
    </>
  )
}

function SectionHead({ section, aside }: { section: Section; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <Lines as="h2" className="font-display text-[clamp(36px,6vw,64px)]" lines={[section.heading]} />
        <Reveal delay={0.1} className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
          {section.kicker}
        </Reveal>
      </div>
      {aside}
    </div>
  )
}

function WorkSection({ section }: { section: Section }) {
  const { content, theme } = useCms()
  return (
    <>
      <SectionHead section={section} aside={<Reveal className="hidden text-[14px] text-muted sm:block">{content.projects.length} entries, 2018 to now</Reveal>} />
      <Work projects={content.projects} companies={content.companies} layout={theme.work} />
    </>
  )
}

function AboutSection() {
  const { content } = useCms()
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
      <Reveal>
        <Parallax src={content.hero.portrait} fallback={content.hero.portraitFallback} alt={content.site.name} className="aspect-[3/4] max-w-[460px] rounded-image" strength={6} />
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          {content.site.socials.map((social) => (
            <li key={social.label}>
              <a href={social.href} className="link-draw inline-flex items-center gap-1 text-muted hover:text-fg">
                {social.label} <ArrowUpRight className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </Reveal>
      <div>
        <Lines as="h2" className="font-display text-balance text-[clamp(34px,5vw,58px)]" lines={content.about.headline} />
        <Reveal delay={0.15} className="mt-7 flex flex-col gap-4 text-pretty text-[16.5px] leading-relaxed text-muted">
          {content.about.paragraphs.slice(0, 2).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Reveal>
        <Reveal delay={0.22} className="mt-10 grid grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4">
          {content.about.facts.map((fact: Stat) => (
            <div key={fact.label}>
              <p className="font-display text-[34px] leading-none sm:text-[42px]">{fact.value}</p>
              <p className="mt-2 text-[12.5px] leading-snug text-muted">{fact.label}</p>
            </div>
          ))}
        </Reveal>
        <Reveal delay={0.3} className="mt-9">
          <Link to="/about" className="link-draw inline-flex items-center gap-1.5 text-[15px] font-medium">
            More about me <ArrowUpRight className="size-4" />
          </Link>
        </Reveal>
      </div>
    </div>
  )
}

function ServicesSection({ section }: { section: Section }) {
  const { content } = useCms()
  const [open, setOpen] = useState(0)
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-20">
      <SectionHead section={section} />
      <ul className="border-t border-line">
        {content.services.map((service, index) => {
          const isOpen = open === index
          return (
            <li key={service.title} className="border-b border-line">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : index)} className="group flex w-full items-center gap-5 py-6 text-left">
                <span className="w-8 shrink-0 text-[13px] tabular-nums text-faint">0{index + 1}</span>
                <span className={cx('font-display flex-1 text-[clamp(24px,4vw,42px)] transition-colors', isOpen ? 'text-fg' : 'text-fg/60 group-hover:text-fg')}>{service.title}</span>
                <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px] border border-line-strong transition-colors duration-300', isOpen && 'border-fg bg-fg text-bg')}>
                  <Plus className={cx('size-4 transition-transform duration-500', isOpen && 'rotate-45')} />
                </span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden">
                    <p className="max-w-xl pb-7 pl-13 text-pretty text-[16px] leading-relaxed text-muted">{service.body}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function CredentialsSection({ section }: { section: Section }) {
  const { content } = useCms()
  return (
    <div className="rounded-[var(--radius-card)] bg-fg px-6 py-12 text-bg sm:px-12 sm:py-16">
      <SectionHead section={section} />
      <ul className="mt-10 grid gap-x-10 border-t border-bg/15 sm:grid-cols-2">
        {content.certifications.map((cert) => (
          <li key={`${cert.name}-${cert.period}`} className="grid gap-1 border-b border-bg/15 py-4 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-4">
            <span>
              <span className="block text-[15px] font-medium">{cert.name}</span>
              <span className="block text-[13px] text-bg/55">{cert.issuer}{cert.credential ? ` · ${cert.credential}` : ''}</span>
            </span>
            <span className="text-[12.5px] tabular-nums text-bg/40">{cert.period}</span>
          </li>
        ))}
      </ul>
      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        {content.honors.map((honor) => (
          <div key={honor.title} className="flex gap-3">
            <Award className="mt-0.5 size-4 shrink-0 text-bg/50" />
            <div>
              <p className="text-[14px] font-medium">{honor.title}</p>
              <p className="text-[12.5px] text-bg/55">{honor.year} · {honor.detail}</p>
            </div>
          </div>
        ))}
      </div>
      <Magnetic className="mt-9">
        <a href={content.site.socials[0]?.href ?? '#'} className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-bg/20 px-5 text-[13.5px] font-medium transition-colors hover:bg-bg hover:text-fg">
          View LinkedIn <ArrowUpRight className="size-4" />
        </a>
      </Magnetic>
    </div>
  )
}

function ExperienceSection({ section }: { section: Section }) {
  const { content } = useCms()
  return (
    <>
      <SectionHead section={section} />
      <ol className="mt-10 border-t border-line">
        {content.experience.map((item) => (
          <li key={`${item.org}-${item.period}`} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[180px_1fr] sm:gap-8">
            <span className="text-[13px] tabular-nums text-faint">{item.period}</span>
            <div>
              <p className="text-[17px] font-medium">{item.title}</p>
              <p className="text-[13.5px] text-muted">{item.org} · {item.place}</p>
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">{item.summary}</p>
            </div>
          </li>
        ))}
      </ol>
      <Reveal className="mt-6">
        <Link to="/about" className="link-draw inline-flex items-center gap-1.5 text-[14px] font-medium">
          Full history, skills and references <ArrowUpRight className="size-4" />
        </Link>
      </Reveal>
    </>
  )
}

// Slow colour fields behind the hero, built from the active theme's accent.
function HeroField() {
  const { theme } = useCms()
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_72%,transparent_98%)]">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, ease }} className="absolute inset-0">
        <div className="round absolute -top-[30%] right-[-10%] h-[90%] w-[65%] animate-drift-a rounded-full blur-3xl" style={{ background: `radial-gradient(closest-side, ${theme.palette.accent}55, transparent)` }} />
        <div className="round absolute -top-[20%] left-[-14%] h-[80%] w-[60%] animate-drift-b rounded-full blur-3xl" style={{ background: `radial-gradient(closest-side, ${theme.palette.surface2}, transparent)` }} />
        <div className="round absolute top-[30%] left-[40%] h-[65%] w-[52%] animate-drift-c rounded-full blur-3xl" style={{ background: `radial-gradient(closest-side, ${theme.palette.lineStrong}88, transparent)` }} />
      </motion.div>
      {theme.grain && <div className="grain absolute inset-0" />}
    </div>
  )
}
