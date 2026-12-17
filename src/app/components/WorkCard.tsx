import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'

import { cx } from '../lib/cx'
import { companyName, projectPhoto } from '../../data/content'
import type { Company, Project } from '../../data/types'
import { Parallax } from './motion'

type Layout = 'grid' | 'list' | 'magazine'

export function Work({ projects, companies, layout }: { projects: Project[]; companies: Company[]; layout: Layout }) {
  if (projects.length === 0) {
    return <p className="mt-10 max-w-xl border-t border-line pt-6 text-[15px] text-muted">No work entries yet. Add the first one in the content studio.</p>
  }
  if (layout === 'list') return <WorkList projects={projects} companies={companies} />
  if (layout === 'magazine') return <WorkMagazine projects={projects} />
  return (
    <div className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:gap-x-8 lg:gap-y-20">
      {projects.map((project, index) => (
        <WorkCard key={project.slug} project={project} companies={companies} index={index} />
      ))}
    </div>
  )
}

export function WorkCard({ project, companies, index = 0 }: { project: Project; companies: Company[]; index?: number }) {
  const company = companyName(project, companies)
  return (
    <Link to={`/work/${project.slug}`} className={cx('group block', project.size === 'large' ? 'md:col-span-2' : 'md:col-span-1')} style={{ animationDelay: `${index * 60}ms` }}>
      <div className={cx('relative overflow-hidden rounded-image', project.size === 'large' ? 'aspect-[16/10]' : 'aspect-[4/5] md:aspect-[4/4.6]')} style={{ background: project.tint }}>
        <div className="absolute inset-0 transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]">
          <Parallax src={projectPhoto(project)} alt="" fallback={project.fallback} className="size-full" strength={6} />
        </div>
        <span className="pointer-events-none absolute bottom-4 right-4 grid size-11 translate-y-2 place-items-center rounded-full bg-bg/90 text-fg opacity-0 backdrop-blur transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:translate-y-0">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h3 className="font-display text-[26px] sm:text-[32px]">{project.title}</h3>
          {company && <span className="mt-0.5 block truncate text-[13px] text-muted">{company}</span>}
        </div>
        <p className="shrink-0 whitespace-nowrap text-[13.5px] text-muted">
          {project.category}
          <span className="ml-3 tabular-nums text-faint">{project.year}</span>
        </p>
      </div>
    </Link>
  )
}

function WorkList({ projects, companies }: { projects: Project[]; companies: Company[] }) {
  return (
    <ul className="mt-10 border-t border-line">
      {projects.map((project, index) => (
        <li key={project.slug} className="border-b border-line">
          <Link to={`/work/${project.slug}`} className="group grid grid-cols-[2.2rem_1fr_auto] items-center gap-4 py-6 sm:grid-cols-[3rem_1fr_14rem_5rem] sm:gap-6">
            <span className="text-[12px] tabular-nums text-faint">{String(index + 1).padStart(2, '0')}</span>
            <span className="min-w-0">
              <span className="font-display block truncate text-[26px] transition-transform duration-500 group-hover:translate-x-1 sm:text-[34px]">{project.title}</span>
              <span className="mt-0.5 block truncate text-[13px] text-muted">{companyName(project, companies)}</span>
            </span>
            <span className="hidden text-[13px] text-muted sm:block">{project.category}</span>
            <span className="flex items-center justify-end gap-3 text-[13px] tabular-nums text-faint">
              {project.year.split(' ')[0]}
              <span className="image-frame hidden size-14 overflow-hidden rounded-[10px] sm:block">
                <img src={projectPhoto(project)} alt="" className="size-full object-cover" loading="lazy" onError={(e) => (e.currentTarget.src = project.fallback)} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function WorkMagazine({ projects }: { projects: Project[] }) {
  return (
    <div className="mt-12 grid gap-x-8 gap-y-16 sm:grid-cols-12">
      {projects.map((project, index) => {
        const wide = project.size === 'large' || index % 5 === 0
        return (
          <Link
            key={project.slug}
            to={`/work/${project.slug}`}
            className={cx(
              'group block',
              wide ? 'sm:col-span-8' : index % 2 ? 'sm:col-span-4 sm:mt-16' : 'sm:col-span-4',
            )}
          >
            <div className={cx('overflow-hidden rounded-image', wide ? 'aspect-[16/10]' : 'aspect-[3/4]')} style={{ background: project.tint }}>
              <img
                src={projectPhoto(project)}
                alt=""
                width={1600}
                height={1000}
                loading="lazy"
                decoding="async"
                onError={(e) => (e.currentTarget.src = project.fallback)}
                className="size-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <h3 className="font-display text-[24px] sm:text-[30px]">{project.title}</h3>
              <span className="whitespace-nowrap text-[12px] uppercase tracking-[0.1em] text-faint">{project.year}</span>
            </div>
            <p className="mt-2 max-w-md text-[14px] leading-relaxed text-muted">{project.summary}</p>
          </Link>
        )
      })}
    </div>
  )
}
