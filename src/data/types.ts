// The shape of every editable thing on the site. The CMS writes these objects;
// the pages only read them. Keep this file in sync with `content.ts`.

export interface Social {
  label: string
  href: string
}

export interface HeroCopy {
  eyebrow: string
  headline: string[]
  intro: string
  portrait: string
  /** A 3D avatar, shown when the portrait is missing or fails. */
  portraitFallback: string
  note: string
}

export type CoreSectionId = 'work' | 'about' | 'services' | 'credentials' | 'experience'

export interface Section {
  id: string
  /** Which block to render. The five core sections leave it empty and use `id`. */
  kind?: CoreSectionId | 'custom'
  label: string
  heading: string
  kicker: string
  visible: boolean
  /** Paragraphs for a custom section. */
  body?: string[]
}

export interface Stat {
  value: string
  label: string
}

export interface Service {
  title: string
  body: string
}

export interface ExperienceItem {
  period: string
  title: string
  org: string
  place: string
  summary: string
  points: string[]
}

export interface EducationItem {
  period: string
  title: string
  school: string
  detail: string
  points: string[]
}

export interface Certification {
  name: string
  issuer: string
  period: string
  credential?: string
  verify?: string
}

export interface Honor {
  year: string
  title: string
  detail: string
}

export interface SkillGroup {
  title: string
  items: string[]
}

export interface Language {
  name: string
  level: string
  note?: string
}

export interface Recommendation {
  quote: string
  name: string
  role: string
}

export interface VolunteeringItem {
  role: string
  org: string
  period: string
  points: string[]
}

export interface Company {
  id: string
  name: string
  /** What the company does, in a few words. */
  sector: string
  location: string
  website?: string
  /** One or two lines about the company, as on a CV. */
  summary: string
}

export interface Project {
  slug: string
  title: string
  /** The company the work was for. Empty for an independent project. */
  companyId: string
  category: string
  year: string
  cover: string
  /** Shown when `cover` is empty or fails. Each one is chosen for the subject. */
  fallback: string
  tint: string
  summary: string
  role: string[]
  deliverables: string[]
  link?: string
  body: string[]
  size: 'large' | 'small'
  featured: boolean
}

export interface SiteCopy {
  name: string
  role: string
  headline: string
  location: string
  timezone: string
  available: boolean
  availabilityNote: string
  intro: string
  socials: Social[]
  marquee: string[]
}

export interface AboutCopy {
  headline: string[]
  paragraphs: string[]
  facts: Stat[]
}

export interface Content {
  version: number
  site: SiteCopy
  hero: HeroCopy
  sections: Section[]
  about: AboutCopy
  services: Service[]
  companies: Company[]
  projects: Project[]
  experience: ExperienceItem[]
  education: EducationItem[]
  certifications: Certification[]
  honors: Honor[]
  skills: SkillGroup[]
  languages: Language[]
  volunteering: VolunteeringItem[]
  recommendations: Recommendation[]
  contact: { heading: string; note: string; success: string }
}

export type FontKey = 'bricolage' | 'fraunces' | 'space' | 'jetbrains' | 'inter'

export interface Theme {
  preset: string
  palette: {
    bg: string
    surface: string
    surface2: string
    line: string
    lineStrong: string
    fg: string
    muted: string
    faint: string
    accent: string
  }
  displayFont: FontKey
  bodyFont: FontKey
  radius: number
  density: 'compact' | 'comfortable' | 'airy'
  hero: 'split' | 'centered' | 'poster' | 'editorial'
  work: 'grid' | 'list' | 'magazine'
  nav: 'inline' | 'centered' | 'pill'
  grain: boolean
}

export interface SiteState {
  content: Content
  theme: Theme
}
