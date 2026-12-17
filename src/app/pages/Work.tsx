import { motion } from 'motion/react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { useCms } from '../../cms/context'
import { companyName, projectCompany, projectPhoto } from '../../data/content'
import { Lines, Parallax, Reveal } from '../components/motion'
import { NotFound } from './NotFound'

const ease = [0.22, 1, 0.36, 1] as const

export function Work() {
  const { slug } = useParams()
  const { content } = useCms()
  const projects = content.projects
  const project = projects.find((item) => item.slug === slug)
  if (!project) return <NotFound />
  const index = projects.findIndex((item) => item.slug === project.slug)
  const next = projects.length > 1 ? projects[(index + 1) % projects.length] : undefined
  const company = projectCompany(project, content.companies)

  return (
    <article className="mx-auto max-w-[1400px] px-5 pt-28 sm:px-8 sm:pt-36">
      <Link to="/#work" className="inline-flex h-9 items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-fg">
        <ArrowLeft className="size-4" /> All work
      </Link>

      <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <Lines as="h1" className="font-display text-[clamp(48px,9vw,140px)]" lines={[project.title]} />
        <Reveal delay={0.2} className="max-w-md text-pretty text-[17px] leading-relaxed text-muted lg:pb-4">
          {project.summary}
        </Reveal>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.1, delay: 0.2, ease }}
        className="mt-12 overflow-hidden rounded-[var(--radius-image)]"
        style={{ background: project.tint }}
      >
        <Parallax src={projectPhoto(project)} fallback={project.fallback} alt={project.title} className="aspect-[16/10] sm:aspect-[16/9]" strength={5} priority width={1600} height={900} />
      </motion.div>

      <div className="mt-16 grid gap-12 lg:grid-cols-[320px_1fr] lg:gap-24">
        <Reveal>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 text-[14px] lg:grid-cols-1">
            {[
              ...(companyName(project, content.companies) ? [['Company', companyName(project, content.companies)]] : []),
              ['Sector', company?.sector ?? ''],
              ['Location', company?.location ?? ''],
              ['Year', project.year],
              ['Category', project.category],
              ['Role', project.role.join(', ')],
              ['Delivered', project.deliverables.join(', ')],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
              <div key={label} className="border-t border-line pt-3">
                <dt className="text-muted">{label}</dt>
                <dd className="mt-1 text-fg">{value}</dd>
              </div>
            ))}
            {company?.website && (
              <div className="border-t border-line pt-3">
                <dt className="text-muted">Company site</dt>
                <dd className="mt-1">
                  <a href={company.website} target="_blank" rel="noreferrer" className="link-draw inline-flex items-center gap-1 font-medium">
                    {company.website.replace(/^https?:\/\//, '')} <ArrowUpRight className="size-4" />
                  </a>
                </dd>
              </div>
            )}
            {project.link && (
              <div className="border-t border-line pt-3">
                <a href={project.link} className="link-draw inline-flex items-center gap-1 font-medium">
                  Visit the site <ArrowUpRight className="size-4" />
                </a>
              </div>
            )}
          </dl>
        </Reveal>
        <div className="max-w-2xl">
          {project.body.map((paragraph, i) => (
            <Reveal key={i} delay={i * 0.05}>
              <p className={`text-pretty leading-relaxed text-fg/90 ${i === 0 ? 'font-display text-[26px] leading-[1.2] sm:text-[34px]' : 'mt-6 text-[16.5px] text-muted'}`}>{paragraph}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-2">
        <Reveal>
          <div className="image-frame relative aspect-[4/3] rounded-image" style={{ background: project.tint }}>
            <img src={projectPhoto(project)} alt="" width={1600} height={1200} loading="lazy" decoding="async" onError={(e) => (e.currentTarget.src = project.fallback)} className="absolute inset-0 size-full object-cover" style={{ transform: 'scale(1.6)', transformOrigin: '30% 40%' }} />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="image-frame relative aspect-[4/3] rounded-image" style={{ background: project.tint }}>
            <img src={projectPhoto(project)} alt="" width={1600} height={1200} loading="lazy" decoding="async" onError={(e) => (e.currentTarget.src = project.fallback)} className="absolute inset-0 size-full object-cover" style={{ transform: 'scale(2.2)', transformOrigin: '70% 65%' }} />
          </div>
        </Reveal>
      </div>

      {next && (
        <Link to={`/work/${next.slug}`} className="group mt-28 block border-t border-line pt-10">
          <p className="text-[14px] text-muted">Next project</p>
          <div className="mt-3 flex items-end justify-between gap-6">
            <h2 className="font-display text-[clamp(40px,8vw,112px)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3 motion-reduce:transform-none">{next.title}</h2>
            <span className="image-frame hidden aspect-[4/3] w-[240px] shrink-0 rounded-[20px] sm:block" style={{ background: next.tint }}>
              <img
                src={projectPhoto(next)}
                alt=""
                width={1600}
                height={1200}
                loading="lazy"
                decoding="async"
                onError={(e) => (e.currentTarget.src = next.fallback)}
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </span>
          </div>
        </Link>
      )}
    </article>
  )
}
