import { projectPhoto } from '../data/content'
import type { Content, Project } from '../data/types'

// Shared SEO rules for the Worker (first response, crawlers) and the browser
// (client-side navigation). Keep this file free of DOM and Worker APIs.

export type SeoRoute =
  | { kind: 'home' }
  | { kind: 'about' }
  | { kind: 'work'; project: Project }
  | { kind: 'notFound' }
  | { kind: 'adminLogin' }
  | { kind: 'admin' }

export interface SeoHead {
  title: string
  description: string
  canonical: string
  robots: string
  type: 'website' | 'profile' | 'article'
  image: string
  imageAlt: string
  siteName: string
  jsonLd: Record<string, unknown>[]
  route: SeoRoute
}

export const NOINDEX = 'noindex, nofollow'
export const INDEXABLE = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
export const NOT_FOUND_ROBOTS = 'noindex, follow'

export function normalizeOrigin(raw: string | undefined | null): string {
  if (!raw) return ''
  try {
    const url = new URL(raw.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''
    return url.origin
  } catch {
    return ''
  }
}

export function normalizePath(raw: string): string {
  let path = (raw.split('?')[0] ?? '/').split('#')[0] ?? '/'
  if (!path.startsWith('/')) path = `/${path}`
  path = path.replace(/\/{2,}/g, '/')
  if (path.length > 1) path = path.replace(/\/+$/, '')
  return path || '/'
}

/** Decode a route segment without throwing on malformed percent escapes. */
function decodeSegment(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function findProject(pathname: string, content: Content): Project | undefined {
  const match = normalizePath(pathname).match(/^\/work\/([^/]+)$/)
  if (!match) return undefined
  const slug = decodeSegment(match[1] ?? '')
  return content.projects.find((project) => project.slug === slug && slug.length > 0)
}

export function resolveRoute(pathname: string, content: Content): SeoRoute {
  const path = normalizePath(pathname)
  if (path === '/admin/login') return { kind: 'adminLogin' }
  if (path === '/admin' || path.startsWith('/admin/')) return { kind: 'admin' }
  if (path === '/') return { kind: 'home' }
  if (path === '/about') return { kind: 'about' }
  const project = findProject(path, content)
  if (project) return { kind: 'work', project }
  return { kind: 'notFound' }
}

export function isPublicRoute(route: SeoRoute) {
  return route.kind === 'home' || route.kind === 'about' || route.kind === 'work' || route.kind === 'notFound'
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export function trimText(value: string, max = 158): string {
  const flat = value.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  const cut = flat.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, '')}…`
}

function capitalize(value: string) {
  const text = value.trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

export function formatRole(value: string) {
  const small = new Set(['and', 'or', 'of', 'for', 'in', 'to', 'a', 'an', 'the'])
  return value
    .trim()
    .split(/\s+/)
    .map((word, index) => {
      const lower = word.toLowerCase()
      if (lower === 'it') return 'IT'
      if (index > 0 && small.has(lower)) return lower
      return capitalize(lower)
    })
    .join(' ')
}

function absolute(origin: string, path: string) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  if (!origin) return ''
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`
}

function pagePath(route: SeoRoute): string {
  if (route.kind === 'work') return `/work/${encodeURIComponent(route.project.slug)}`
  if (route.kind === 'about') return '/about'
  if (route.kind === 'adminLogin') return '/admin/login'
  if (route.kind === 'admin') return '/admin'
  return '/'
}

function imagePath(route: SeoRoute, content: Content): string {
  if (route.kind === 'work') {
    const photo = projectPhoto(route.project)
    return photo.startsWith('data:') ? '/images/portrait.jpeg' : photo
  }
  if (route.kind === 'home' || route.kind === 'about') {
    return content.hero.portrait.startsWith('data:') || !content.hero.portrait ? '/images/portrait.jpeg' : content.hero.portrait
  }
  return ''
}

export function buildSeo(input: { origin?: string; path: string; content: Content; hashRouter?: boolean }): SeoHead {
  const { content, hashRouter } = input
  const origin = hashRouter ? '' : normalizeOrigin(input.origin)
  const route = resolveRoute(input.path, content)
  const path = pagePath(route)
  const canonical = route.kind === 'notFound' || route.kind === 'admin' || route.kind === 'adminLogin' ? '' : absolute(origin, path)
  const portrait = absolute(origin, imagePath({ kind: 'home' }, content))
  const siteName = content.site.name
  const roleLabel = formatRole(content.site.role)
  const homeDescription = trimText(content.site.intro || content.hero.intro)
  const pageUrl = (anchor = '') => `${origin || ''}/${anchor}`

  const personId = `${origin}/#person`
  const websiteId = `${origin}/#website`

  const person: Record<string, unknown> = {
    '@type': 'Person',
    '@id': personId,
    name: siteName,
    url: origin ? `${origin}/` : undefined,
    image: portrait || undefined,
    jobTitle: roleLabel,
    description: content.hero.intro || homeDescription,
    address: {
      '@type': 'PostalAddress',
      addressLocality: content.site.location,
      addressCountry: 'ID',
    },
    sameAs: content.site.socials.map((social) => social.href).filter(Boolean),
    knowsAbout: Array.from(new Set(content.skills.flatMap((group) => group.items))).slice(0, 24),
    alumniOf: content.education.map((item) => ({ '@type': 'CollegeOrUniversity', name: item.school })),
    hasCredential: content.certifications.map((cert) => ({
      '@type': 'EducationalOccupationalCredential',
      name: cert.name,
      credentialCategory: 'certification',
      recognizedBy: { '@type': 'Organization', name: cert.issuer },
    })),
  }

  const webSite: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': websiteId,
    url: origin ? `${origin}/` : undefined,
    name: `${siteName} — ${roleLabel}`,
    description: homeDescription,
    inLanguage: 'en',
    author: { '@id': personId },
  }

  const breadcrumb = (items: Array<[string, string]>) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, itemPath], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absolute(origin, itemPath),
    })),
  })

  if (route.kind === 'home') {
    return {
      title: `${siteName} — ${roleLabel}`,
      description: homeDescription,
      canonical,
      robots: INDEXABLE,
      type: 'website',
      image: portrait,
      imageAlt: `Portrait of ${siteName}`,
      siteName,
      route,
      jsonLd: [
        webSite,
        person,
        {
          '@type': 'ProfilePage',
          '@id': `${origin}/#profile`,
          url: origin ? `${origin}/` : undefined,
          name: `${siteName} — ${roleLabel}`,
          isPartOf: { '@id': websiteId },
          mainEntity: { '@id': personId },
          hasPart: {
            '@type': 'ItemList',
            name: 'Selected work',
            itemListElement: content.projects.map((project, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: absolute(origin, `/work/${encodeURIComponent(project.slug)}`),
              name: project.title,
            })),
          },
        },
      ],
    }
  }

  if (route.kind === 'about') {
    return {
      title: `About ${siteName} — ${roleLabel}`,
      description: trimText(content.about.paragraphs[0] || homeDescription),
      canonical,
      robots: INDEXABLE,
      type: 'profile',
      image: portrait,
      imageAlt: `Portrait of ${siteName}`,
      siteName,
      route,
      jsonLd: [
        {
          '@type': 'AboutPage',
          '@id': `${origin}/about#page`,
          url: canonical || undefined,
          name: `About ${siteName}`,
          isPartOf: { '@id': websiteId },
          mainEntity: { '@id': personId },
          about: { '@id': personId },
        },
        person,
        breadcrumb([
          ['Home', '/'],
          ['About', '/about'],
        ]),
      ],
    }
  }

  if (route.kind === 'work') {
    const { project } = route
    const company = content.companies.find((item) => item.id === project.companyId)
    const photo = absolute(origin, imagePath(route, content))
    const description = trimText(project.summary || project.body[0] || homeDescription)
    return {
      title: `${project.title} — ${project.category} | ${siteName}`,
      description,
      canonical,
      robots: INDEXABLE,
      type: 'article',
      image: photo,
      imageAlt: `${project.title}: ${project.category}`,
      siteName,
      route,
      jsonLd: [
        {
          '@type': 'CreativeWork',
          '@id': `${canonical || pageUrl()}#work`,
          url: canonical || undefined,
          name: project.title,
          headline: project.title,
          description,
          genre: project.category,
          keywords: project.deliverables.join(', ') || undefined,
          image: photo || undefined,
          creator: { '@id': personId },
          about: company ? { '@type': 'Organization', name: company.name } : undefined,
          isPartOf: { '@id': websiteId },
        },
        person,
        breadcrumb([
          ['Home', '/'],
          ['Work', '/#work'],
          [project.title, `/work/${encodeURIComponent(project.slug)}`],
        ]),
      ],
    }
  }

  if (route.kind === 'notFound') {
    return {
      title: `Page not found — ${siteName}`,
      description: 'The page you asked for does not exist. Go back to the portfolio home page.',
      canonical: '',
      robots: NOT_FOUND_ROBOTS,
      type: 'website',
      image: '',
      imageAlt: '',
      siteName,
      route,
      jsonLd: [],
    }
  }

  return {
    title: route.kind === 'adminLogin' ? `Admin sign in — ${siteName}` : `Content studio — ${siteName}`,
    description: 'Private content studio. Sign in is required.',
    canonical: '',
    robots: NOINDEX,
    type: 'website',
    image: '',
    imageAlt: '',
    siteName,
    route,
    jsonLd: [],
  }
}

/** Head tags for the first HTML response. Client navigation reuses the same data. */
export function renderHead(seo: SeoHead, options: { verification?: string } = {}): string {
  const tags: string[] = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`,
  ]
  if (options.verification) tags.push(`<meta name="google-site-verification" content="${escapeHtml(options.verification)}" />`)
  if (seo.canonical) tags.push(`<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`)
  if (seo.image && (seo.route.kind === 'home' || seo.route.kind === 'about' || seo.route.kind === 'work')) {
    tags.push(`<link rel="preload" as="image" href="${escapeHtml(seo.image)}" fetchpriority="high" />`)
  }

  tags.push(
    `<meta property="og:type" content="${escapeHtml(seo.type)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(seo.siteName)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  )
  if (seo.canonical) tags.push(`<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`)
  if (seo.image) {
    tags.push(`<meta property="og:image" content="${escapeHtml(seo.image)}" />`)
    if (seo.imageAlt) tags.push(`<meta property="og:image:alt" content="${escapeHtml(seo.imageAlt)}" />`)
  }
  tags.push(
    `<meta name="twitter:card" content="${seo.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
  )
  if (seo.image) tags.push(`<meta name="twitter:image" content="${escapeHtml(seo.image)}" />`)

  for (const item of seo.jsonLd) {
    tags.push(`<script type="application/ld+json" data-seo-jsonld>${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`)
  }
  return tags.join('\n    ')
}
