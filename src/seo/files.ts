import { companyName } from '../data/content'
import type { Content, Project } from '../data/types'
import { escapeHtml, formatRole } from './meta'

// Machine-readable files served by the Worker from the live content.
// They always match what visitors see, including CMS edits.

export function robotsTxt(origin: string): string {
  const lines = [
    '# Public portfolio: search engines and AI answer engines may crawl and cite it.',
    '# The admin studio and API are private.',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    '# Search and answer crawlers',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: Claude-SearchBot',
    'Allow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ]
  return lines.join('\n')
}

const xml = (value: unknown) => escapeHtml(value)

function sitemapEntry(origin: string, path: string, title: string, description: string, image: string) {
  return [
    '  <url>',
    `    <loc>${xml(`${origin}${path}`)}</loc>`,
    `    <title>${xml(title)}</title>`,
    `    <description>${xml(description)}</description>`,
    image ? `    <image:image><image:loc>${xml(image)}</image:loc></image:image>` : '',
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n')
}

export function sitemapXml(origin: string, content: Content): string {
  const photo = (path: string) => (/^https?:\/\//i.test(path) ? path : `${origin}${path.startsWith('/') ? path : `/${path}`}`)
  const portrait = content.hero.portrait.startsWith('data:') || !content.hero.portrait ? `${origin}/images/portrait.jpeg` : photo(content.hero.portrait)
  const urls = [
    sitemapEntry(origin, '/', `${content.site.name} — ${formatRole(content.site.role)}`, content.site.intro, portrait),
    sitemapEntry(origin, '/about', `About ${content.site.name}`, content.about.paragraphs[0] ?? content.site.intro, portrait),
    ...content.projects.map((project: Project) => {
      const cover = project.cover && !project.cover.startsWith('data:') ? project.cover : project.cover ? '/images/portrait.jpeg' : project.fallback
      return sitemapEntry(origin, `/work/${encodeURIComponent(project.slug)}`, project.title, project.summary, /^https?:\/\//i.test(cover) ? cover : photo(cover))
    }),
  ]
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

function workLine(origin: string, project: Project, content: Content) {
  const company = companyName(project, content.companies)
  return `- [${project.title}](${origin}/work/${encodeURIComponent(project.slug)}): ${project.category}${project.year ? `, ${project.year}` : ''}${company ? `, ${company}` : ''}. ${project.summary}`
}

export function llmsTxt(origin: string, content: Content): string {
  const { site, about, contact } = content
  const socials = site.socials.map((social) => `[${social.label}](${social.href})`).join(', ')
  return [
    `# ${site.name} — ${formatRole(site.role)}`,
    '',
    `> ${content.hero.intro}`,
    '',
    `Location: ${site.location}, Indonesia`,
    `Availability: ${site.available ? site.availabilityNote : 'Not available at the moment'}`,
    `Profiles: ${socials}`,
    '',
    '## Key pages',
    `- [Home](${origin}/): ${content.site.intro}`,
    `- [About](${origin}/about): ${about.paragraphs[0] ?? about.headline.join(' ')}`,
    `- [Full text for AI](${origin}/llms-full.txt): complete CV, work history, projects, skills and credentials in Markdown`,
    '',
    '## Selected work',
    ...content.projects.map((project) => workLine(origin, project, content)),
    '',
    '## Expertise',
    ...content.skills.map((group) => `- ${group.title}: ${group.items.join(', ')}`),
    '',
    '## Credentials',
    ...content.certifications.map((cert) => `- ${cert.name}, ${cert.issuer} (${cert.period})${cert.credential ? `, ID ${cert.credential}` : ''}`),
    '',
    '## Contact',
    `${contact.note} Use the contact form at ${origin}/#contact or connect on ${socials}.`,
    '',
  ].join('\n')
}

export function llmsFullTxt(origin: string, content: Content): string {
  const { site, hero, about, contact } = content
  const lines: string[] = [
    `# ${site.name}`,
    '',
    `${formatRole(site.role)} · ${site.location}, Indonesia`,
    '',
    `Availability: ${site.available ? site.availabilityNote : 'Not available at the moment'}`,
    `Website: ${origin}/`,
    `About: ${origin}/about`,
    `Profiles: ${site.socials.map((social) => `${social.label} (${social.href})`).join(', ')}`,
    '',
    '## Summary',
    '',
    site.intro,
    '',
    hero.intro,
    '',
    hero.note,
    '',
    '## Facts',
    '',
    ...about.facts.map((fact) => `- ${fact.value}: ${fact.label}`),
    '',
    '## About',
    '',
    ...about.paragraphs.flatMap((paragraph) => [paragraph, '']),
    '## Selected work',
    '',
  ]

  for (const project of content.projects) {
    const company = companyName(project, content.companies)
    lines.push(`### ${project.title}`, '')
    lines.push(`${project.category}${project.year ? ` · ${project.year}` : ''}${company ? ` · ${company}` : ''}`, '')
    lines.push(`${origin}/work/${encodeURIComponent(project.slug)}`, '')
    lines.push(project.summary, '')
    if (project.role.length) lines.push(`Role: ${project.role.join(', ')}`, '')
    if (project.deliverables.length) lines.push(`Delivered: ${project.deliverables.join(', ')}`, '')
    for (const paragraph of project.body.filter(Boolean)) lines.push(paragraph, '')
  }

  lines.push('## Experience', '')
  for (const item of content.experience) {
    lines.push(`### ${item.title} — ${item.org}`, '')
    lines.push(`${item.place} · ${item.period}`, '')
    if (item.summary) lines.push(item.summary, '')
    for (const point of item.points.filter(Boolean)) lines.push(`- ${point}`)
    lines.push('')
  }

  lines.push('## Education', '')
  for (const item of content.education) {
    lines.push(`### ${item.title} — ${item.school}`, '')
    lines.push(`${item.period}${item.detail ? ` · ${item.detail}` : ''}`, '')
    for (const point of item.points.filter(Boolean)) lines.push(`- ${point}`)
    lines.push('')
  }

  lines.push('## Certifications', '')
  for (const cert of content.certifications) {
    lines.push(`- ${cert.name} — ${cert.issuer} (${cert.period})${cert.credential ? `, ID ${cert.credential}` : ''}`)
  }
  lines.push('', '## Honors', '')
  for (const honor of content.honors) lines.push(`- ${honor.title} (${honor.year}) — ${honor.detail}`)

  lines.push('', '## Skills', '')
  for (const group of content.skills) lines.push(`- ${group.title}: ${group.items.join(', ')}`)

  lines.push('', '## Languages', '')
  for (const language of content.languages) lines.push(`- ${language.name}: ${language.level}${language.note ? ` (${language.note})` : ''}`)

  if (content.volunteering.length) {
    lines.push('', '## Volunteering', '')
    for (const item of content.volunteering) {
      lines.push(`### ${item.role} — ${item.org}`, '', item.period, '')
      for (const point of item.points.filter(Boolean)) lines.push(`- ${point}`)
      lines.push('')
    }
  }

  if (content.recommendations.length) {
    lines.push('## Recommendations', '')
    for (const item of content.recommendations) lines.push(`> “${item.quote}”`, `> — ${item.name}, ${item.role}`, '')
  }

  lines.push('## Contact', '', `${contact.note} Contact form: ${origin}/#contact`, '')
  return lines.join('\n')
}
