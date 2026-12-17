import type { Content, Project, Section } from '../data/types'
import { escapeHtml as e } from './meta'
import type { SeoRoute } from './meta'

// A small, semantic snapshot of each public page. The Worker places it inside
// #root, so crawlers and AI readers get the real text before JavaScript runs.
// React replaces it on mount with createRoot (not hydrate), so there is no
// mismatch risk. Keep classes to ones already used by the app.

const page = 'mx-auto max-w-[1400px] px-5 sm:px-8'
const heading = 'font-display'

function shell(content: Content, body: string) {
  const { site } = content
  const links = site.socials
    .filter((social) => social.href)
    .map((social) => `<a href="${e(social.href)}" rel="me noreferrer">${e(social.label)}</a>`)
    .join(' ')
  return `<header class="${page} flex items-center justify-between py-5"><a href="/">${e(site.name)}</a><nav aria-label="Primary"><a href="/#work">Work</a> <a href="/about">About</a> <a href="/#contact">Contact</a></nav></header><main id="main-content">${body}</main><footer class="${page} border-t border-line py-8"><p>${e(site.name)} — ${e(site.role)}, ${e(site.location)}</p><p>${links}</p></footer>`
}

function sectionHead(section: Section) {
  return `<h2 class="${heading}">${e(section.heading)}</h2>${section.kicker ? `<p>${e(section.kicker)}</p>` : ''}`
}

function projectsList(projects: Project[], companies: Content['companies']) {
  if (projects.length === 0) return '<p>Selected work will appear here.</p>'
  return `<ul>${projects
    .map((project) => {
      const company = companies.find((item) => item.id === project.companyId)?.name ?? ''
      return `<li><a href="/work/${e(encodeURIComponent(project.slug))}">${e(project.title)}</a> — ${e(project.category)}${project.year ? `, ${e(project.year)}` : ''}${company ? ` · ${e(company)}` : ''}. ${e(project.summary)}</li>`
    })
    .join('')}</ul>`
}

function sectionBlock(section: Section, content: Content) {
  const kind = section.kind ?? section.id
  const parts: string[] = [`<section id="${e(section.id)}">`, sectionHead(section)]

  if (kind === 'work') {
    parts.push(projectsList(content.projects, content.companies))
  } else if (kind === 'about') {
    parts.push(content.about.paragraphs.slice(0, 2).map((paragraph) => `<p>${e(paragraph)}</p>`).join(''))
    parts.push(`<p><a href="/about">More about ${e(content.site.name)}</a></p>`)
  } else if (kind === 'services') {
    parts.push(content.services.map((service) => `<h3>${e(service.title)}</h3><p>${e(service.body)}</p>`).join(''))
  } else if (kind === 'credentials') {
    parts.push(
      `<ul>${content.certifications
        .map((cert) => `<li><strong>${e(cert.name)}</strong> — ${e(cert.issuer)}${cert.period ? ` (${e(cert.period)})` : ''}</li>`)
        .join('')}</ul>`,
    )
    parts.push(content.honors.map((honor) => `<p><strong>${e(honor.title)}</strong> (${e(honor.year)}) — ${e(honor.detail)}</p>`).join(''))
  } else if (kind === 'experience') {
    parts.push(
      `<ol>${content.experience
        .map(
          (item) =>
            `<li><strong>${e(item.title)}</strong>, ${e(item.org)}${item.place ? `, ${e(item.place)}` : ''}${item.period ? ` (${e(item.period)})` : ''}<p>${e(item.summary)}</p></li>`,
        )
        .join('')}</ol>`,
    )
  } else {
    parts.push((section.body ?? []).filter((paragraph) => paragraph.trim()).map((paragraph) => `<p>${e(paragraph)}</p>`).join(''))
  }

  parts.push('</section>')
  return parts.join('')
}

function contactBlock(content: Content) {
  const links = content.site.socials
    .filter((social) => social.href)
    .map((social) => `<a href="${e(social.href)}" rel="me noreferrer">${e(social.label)}</a>`)
    .join(' ')
  return `<section id="contact"><h2 class="${heading}">${e(content.contact.heading)}</h2><p>${e(content.contact.note)}</p><p>${e(content.site.available ? content.site.availabilityNote : 'Not available at the moment')}</p><p>${links}</p></section>`
}

function home(content: Content) {
  const hero = content.hero
  const visible = content.sections.filter((section) => section.visible)
  return shell(
    content,
    `<section><p>${e(hero.eyebrow)}</p><h1 class="${heading}">${hero.headline.map(e).join(' ')}</h1><p>${e(hero.intro)}</p><p>${e(hero.note)}</p></section>${visible
      .map((section) => sectionBlock(section, content))
      .join('')}${contactBlock(content)}`,
  )
}

function about(content: Content) {
  const body: string[] = []
  body.push(`<h1 class="${heading}">${content.about.headline.map(e).join(' ')}</h1>`)
  body.push(content.about.paragraphs.map((paragraph) => `<p>${e(paragraph)}</p>`).join(''))
  body.push(`<ul>${content.about.facts.map((fact) => `<li><strong>${e(fact.value)}</strong> ${e(fact.label)}</li>`).join('')}</ul>`)

  body.push(`<h2>Experience</h2><ol>${content.experience
    .map(
      (item) =>
        `<li><h3>${e(item.title)}</h3><p>${e(item.org)} · ${e(item.place)} · ${e(item.period)}</p><p>${e(item.summary)}</p><ul>${item.points
          .filter(Boolean)
          .map((point) => `<li>${e(point)}</li>`)
          .join('')}</ul></li>`,
    )
    .join('')}</ol>`)

  body.push(`<h2>Education</h2><ol>${content.education
    .map(
      (item) =>
        `<li><h3>${e(item.title)}</h3><p>${e(item.school)} · ${e(item.period)}</p><p>${e(item.detail)}</p>${item.points.length ? `<ul>${item.points.map((point) => `<li>${e(point)}</li>`).join('')}</ul>` : ''}</li>`,
    )
    .join('')}</ol>`)

  body.push(`<h2>Certifications</h2><ul>${content.certifications
    .map((cert) => `<li>${e(cert.name)} — ${e(cert.issuer)} (${e(cert.period)})${cert.credential ? `, ID ${e(cert.credential)}` : ''}</li>`)
    .join('')}</ul>`)
  body.push(`<h2>Honors</h2><ul>${content.honors.map((honor) => `<li>${e(honor.title)} (${e(honor.year)}) — ${e(honor.detail)}</li>`).join('')}</ul>`)

  body.push(`<h2>Skills</h2>${content.skills
    .map((group) => `<h3>${e(group.title)}</h3><p>${group.items.map(e).join(', ')}</p>`)
    .join('')}`)
  body.push(`<h2>Languages</h2><ul>${content.languages.map((language) => `<li>${e(language.name)} — ${e(language.level)}${language.note ? ` (${e(language.note)})` : ''}</li>`).join('')}</ul>`)

  if (content.volunteering.length) {
    body.push(`<h2>Volunteering</h2>${content.volunteering
      .map((item) => `<h3>${e(item.role)}, ${e(item.org)} (${e(item.period)})</h3><ul>${item.points.filter(Boolean).map((point) => `<li>${e(point)}</li>`).join('')}</ul>`)
      .join('')}`)
  }

  body.push(`<h2>Recommendations</h2>${content.recommendations
    .map((item) => `<blockquote><p>“${e(item.quote)}”</p><footer>${e(item.name)} — ${e(item.role)}</footer></blockquote>`)
    .join('')}`)
  body.push(`<p><a href="/#contact">Contact ${e(content.site.name)}</a></p>`)

  return shell(content, body.join(''))
}

function work(project: Project, content: Content, index: number) {
  const company = content.companies.find((item) => item.id === project.companyId)
  const next = content.projects[(index + 1) % content.projects.length]
  const facts: Array<[string, string]> = [
    ...(company ? ([['Company', company.name]] as Array<[string, string]>) : []),
    ...(company?.sector ? ([['Sector', company.sector]] as Array<[string, string]>) : []),
    ...(company?.location ? ([['Location', company.location]] as Array<[string, string]>) : []),
    ['Year', project.year],
    ['Category', project.category],
    ['Role', project.role.join(', ')],
    ['Delivered', project.deliverables.join(', ')],
  ]
  const body = [
    `<p><a href="/#work">All work</a></p>`,
    `<h1 class="${heading}">${e(project.title)}</h1>`,
    `<p>${e(project.summary)}</p>`,
    `<dl>${facts
      .filter(([, value]) => value)
      .map(([label, value]) => `<dt>${e(label)}</dt><dd>${e(value)}</dd>`)
      .join('')}</dl>`,
    project.body.filter(Boolean).map((paragraph) => `<p>${e(paragraph)}</p>`).join(''),
    company?.website ? `<p><a href="${e(company.website)}" rel="noreferrer">Company site</a></p>` : '',
    project.link ? `<p><a href="${e(project.link)}" rel="noreferrer">Visit the site</a></p>` : '',
    content.projects.length > 1 && next ? `<p>Next project: <a href="/work/${e(encodeURIComponent(next.slug))}">${e(next.title)}</a></p>` : '',
  ]
  return shell(content, `<article>${body.filter(Boolean).join('')}</article>`)
}

function notFound(content: Content) {
  return shell(
    content,
    `<section><h1 class="${heading}">Page not found</h1><p>The address may be typed wrong, or the page may have moved. Start again from the home page or the work list.</p><p><a href="/">Go to the home page</a> · <a href="/#work">See selected work</a> · <a href="/about">About ${e(content.site.name)}</a></p></section>`,
  )
}

/** Static markup for a route. Admin routes and redirects return an empty root. */
export function renderSnapshot(route: SeoRoute, content: Content): string {
  if (route.kind === 'home') return home(content)
  if (route.kind === 'about') return about(content)
  if (route.kind === 'work') {
    const index = content.projects.findIndex((item) => item.slug === route.project.slug)
    return work(route.project, content, index)
  }
  if (route.kind === 'notFound') return notFound(content)
  return ''
}
