import { ArrowUpRight, Award, Quote } from 'lucide-react'

import { useCms } from '../../cms/context'
import { Lines, Parallax, Reveal } from '../components/motion'

export function About() {
  const { content } = useCms()

  return (
    <article className="mx-auto max-w-[1400px] px-5 pt-28 sm:px-8 sm:pt-36">
      <Lines as="h1" className="font-display text-balance text-[clamp(40px,7vw,104px)]" lines={content.about.headline} />

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
        <div>
          <Reveal>
            <Parallax src={content.hero.portrait} fallback={content.hero.portraitFallback} alt={content.site.name} className="aspect-[3/4] rounded-image" strength={6} />
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
              {content.site.socials.map((social) => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="me noreferrer" className="link-draw inline-flex min-h-6 items-center gap-1 text-muted hover:text-fg">
                    {social.label} <ArrowUpRight className="size-3.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1} className="mt-8 border-t border-line pt-5">
            <p className="text-[12px] uppercase tracking-[0.14em] text-faint">Based in</p>
            <p className="mt-1 text-[15px]">{content.site.location}, Indonesia</p>
            <p className="mt-4 text-[12px] uppercase tracking-[0.14em] text-faint">Languages</p>
            <ul className="mt-1 space-y-1 text-[14px] text-muted">
              {content.languages.map((language) => (
                <li key={language.name}>
                  <span className="text-fg">{language.name}</span> · {language.level}
                  {language.note && <span className="block text-[13px] text-faint">{language.note}</span>}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <div>
          <Reveal className="flex flex-col gap-5 text-pretty text-[17px] leading-relaxed text-muted sm:text-[19px]">
            {content.about.paragraphs.map((paragraph, index) => (
              <p key={index} className={index === 0 ? 'text-[19px] text-fg sm:text-[23px]' : undefined}>
                {paragraph}
              </p>
            ))}
          </Reveal>

          <Reveal delay={0.12} className="mt-12 grid grid-cols-2 gap-6 border-y border-line py-7">
            {content.about.facts.map((fact) => (
              <div key={fact.label}>
                <p className="font-display text-[34px] leading-none sm:text-[44px]">{fact.value}</p>
                <p className="mt-2 text-[13px] leading-snug text-muted">{fact.label}</p>
              </div>
            ))}
          </Reveal>

          <Reveal delay={0.15} className="mt-14">
            <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Experience</h2>
            <ol className="mt-4 border-t border-line">
              {content.experience.map((item) => (
                <li key={`${item.org}-${item.title}-${item.period}`} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[170px_1fr] sm:gap-8">
                  <span className="text-[13px] tabular-nums text-faint">{item.period}</span>
                  <div>
                    <p className="text-[16px] font-medium">{item.title}</p>
                    <p className="text-[13.5px] text-muted">
                      {item.org} · {item.place}
                    </p>
                    <ul className="mt-3 space-y-1.5 text-[14px] leading-relaxed text-muted">
                      {item.points.map((point) => (
                        <li key={point} className="flex gap-2">
                          <span aria-hidden className="mt-[0.55em] size-1 shrink-0 rounded-full bg-accent" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.18} className="mt-14">
            <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Education</h2>
            <ol className="mt-4 border-t border-line">
              {content.education.map((item, index) => (
                <li key={`${item.school}-${index}`} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[170px_1fr] sm:gap-8">
                  <span className="text-[13px] tabular-nums text-faint">{item.period}</span>
                  <div>
                    <p className="text-[16px] font-medium">{item.title}</p>
                    <p className="text-[13.5px] text-muted">{item.school}</p>
                    <p className="mt-1 text-[14px] text-muted">{item.detail}</p>
                    <ul className="mt-2 space-y-1 text-[13.5px] leading-relaxed text-muted">
                      {item.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.2} className="mt-14">
            <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Certifications</h2>
            <ol className="mt-4 grid gap-x-8 border-t border-line sm:grid-cols-2">
              {content.certifications.map((cert) => (
                <li key={`${cert.name}-${cert.period}`} className="flex flex-col justify-between gap-1 border-b border-line py-4">
                  <span>
                    <span className="block text-[15px] font-medium">{cert.name}</span>
                    <span className="block text-[13px] text-muted">{cert.issuer}</span>
                  </span>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4 text-[12.5px] text-faint">
                    <span className="tabular-nums">{cert.period}</span>
                    {cert.verify && (
                      <a href={cert.verify} className="link-draw inline-flex items-center gap-1 text-muted hover:text-fg" target="_blank" rel="noreferrer">
                        Verify <ArrowUpRight className="size-3" />
                      </a>
                    )}
                    {!cert.verify && cert.credential && <span className="font-mono text-[11px]">{cert.credential}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.22} className="mt-14">
            <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Honors</h2>
            <ul className="mt-4 border-t border-line">
              {content.honors.map((honor) => (
                <li key={honor.title} className="flex gap-3 border-b border-line py-4">
                  <Award className="mt-0.5 size-4 shrink-0 text-accent" />
                  <span>
                    <span className="block text-[15px] font-medium">
                      {honor.title} <span className="font-normal text-faint">· {honor.year}</span>
                    </span>
                    <span className="block text-[13.5px] text-muted">{honor.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.24} className="mt-14">
            <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Skills</h2>
            <div className="mt-4 grid gap-8 border-t border-line pt-6 sm:grid-cols-2">
              {content.skills.map((group) => (
                <div key={group.title}>
                  <h3 className="text-[14px] font-medium">{group.title}</h3>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <li key={item} className="rounded-[9px] border border-line-strong px-2.5 py-1 text-[12.5px] text-muted">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Reveal>

          {content.volunteering.length > 0 && (
            <Reveal delay={0.26} className="mt-14">
              <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Volunteering</h2>
              {content.volunteering.map((item) => (
                <div key={item.org} className="mt-4 border-t border-line pt-4">
                  <p className="text-[15px] font-medium">
                    {item.role}, {item.org} <span className="font-normal text-faint">· {item.period}</span>
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[14px] leading-relaxed text-muted">
                    {item.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </Reveal>
          )}

          <Reveal delay={0.28} className="mt-14">
            <h2 className="text-[12px] uppercase tracking-[0.14em] text-faint">Recommendations</h2>
            <div className="mt-4 grid gap-4">
              {content.recommendations.map((item) => (
                <blockquote key={item.name} className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
                  <Quote className="size-4 text-accent" />
                  <p className="mt-3 text-pretty text-[15.5px] leading-relaxed text-fg/90">“{item.quote}”</p>
                  <footer className="mt-4 text-[13px] text-muted">
                    <span className="font-medium text-fg">{item.name}</span> · {item.role}
                  </footer>
                </blockquote>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </article>
  )
}
