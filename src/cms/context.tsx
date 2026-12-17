import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { defaultContent } from '../data/content'
import { applyTheme, defaultTheme, themes } from '../data/themes'
import type { Content, CoreSectionId, Section, SiteState, Theme } from '../data/types'

const LOCAL_KEY = 'iqbal-portfolio-cms-v1'
// Visitors who pick a theme get that choice saved on their device. It is kept
// apart from the CMS draft, so a public click never hides later published edits.
const THEME_KEY = 'iqbal-portfolio-theme-v1'

function isAdminLocation() {
  if (typeof window === 'undefined') return false
  return window.location.pathname.startsWith('/admin') || window.location.hash.startsWith('#/admin')
}

// Older drafts and exports stored the company as a text field on each project,
// first under `client`, then under `company`. Read both and turn each name into
// a company record, so old drafts open with separate companies.
type LegacyProject = { client?: string; company?: string; companyId?: string }
function slugId(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
function normalizeContent(content: Content): Content {
  const companies = [...(content.companies ?? [])]
  const projects = (content.projects ?? []).map((raw) => {
    const project = raw as typeof raw & LegacyProject
    if (typeof project.companyId === 'string') return project
    const legacyName = (project.company ?? project.client ?? '').trim()
    if (!legacyName) return { ...project, companyId: '' }
    let company = companies.find((item) => item.name.toLowerCase() === legacyName.toLowerCase())
    if (!company) {
      let id = slugId(legacyName) || `company-${companies.length + 1}`
      while (companies.some((item) => item.id === id)) id = `${id}-${companies.length + 1}`
      company = { id, name: legacyName, sector: '', location: '', summary: '' }
      companies.push(company)
    }
    const next = { ...project, companyId: company.id } as typeof project
    delete next.client
    delete next.company
    return next
  })
  return { ...content, companies, projects, sections: normalizeSections(content.sections) }
}

const CORE_SECTIONS: CoreSectionId[] = ['work', 'about', 'services', 'credentials', 'experience']

// Older drafts stored only an `id` on each section. Give every section its
// `kind`, and treat any unknown id as a free-text custom section.
function normalizeSections(sections: Section[] | undefined): Section[] {
  return (sections ?? []).map((section) => ({
    ...section,
    kind: section.kind ?? (CORE_SECTIONS.includes(section.id as CoreSectionId) ? (section.id as CoreSectionId) : 'custom'),
  }))
}

function normalizeTheme(theme: Partial<Theme> | undefined): Theme {
  return { ...defaultTheme, ...theme, palette: { ...defaultTheme.palette, ...(theme?.palette ?? {}) } }
}

function readLocal(): SiteState | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SiteState>
    if (!parsed.content || !parsed.theme) return null
    return { content: normalizeContent({ ...defaultContent, ...parsed.content }), theme: normalizeTheme(parsed.theme) }
  } catch {
    return null
  }
}

function writeLocal(state: SiteState) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
  } catch {
    // A full storage quota must not break the editor.
  }
}

function readVisitorTheme(): Theme | null {
  try {
    const raw = localStorage.getItem(THEME_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Theme>
    if (!parsed || typeof parsed !== 'object' || !parsed.palette || typeof parsed.palette.bg !== 'string') return null
    return normalizeTheme(parsed)
  } catch {
    return null
  }
}

function writeVisitorTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(theme))
  } catch {
    // Private mode or a full quota: the theme still applies for this visit.
  }
}

export function isSiteState(value: unknown): value is SiteState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<SiteState>
  return Boolean(candidate.content && typeof candidate.content === 'object' && candidate.content.site && candidate.content.projects && candidate.content.companies)
}

interface CmsValue {
  content: Content
  theme: Theme
  ready: boolean
  revision: number
  setContent: (updater: (draft: Content) => void) => void
  setTheme: (updater: Partial<Theme> | ((draft: Theme) => Theme)) => void
  replaceState: (state: SiteState) => void
  reset: () => void
  saveRemote: () => Promise<{ ok: boolean; error?: string }>
  exportState: () => void
  clearLocal: () => void
}

const CmsContext = createContext<CmsValue | null>(null)

// The site reads from one store: published content from the worker, then the
// local draft on top, then the defaults. Every edit is a function that mutates
// a structured clone, so React sees a new object and history stays simple.
export function CmsProvider({ children }: { children: ReactNode }) {
  const admin = useRef(false)
  const initial = useRef<SiteState | null>(null)
  const visitorTheme = useRef<Theme | null>(null)
  const themeTouched = useRef(false)
  const booted = useRef(false)
  if (!booted.current && typeof window !== 'undefined') {
    booted.current = true
    admin.current = isAdminLocation()
    // Only the studio reads the CMS draft. Public pages show published content
    // plus an optional visitor theme choice.
    if (admin.current) initial.current = readLocal()
    else visitorTheme.current = readVisitorTheme()
  }
  const [state, setState] = useState<SiteState>(() => initial.current ?? { content: defaultContent, theme: visitorTheme.current ?? defaultTheme })
  const [ready, setReady] = useState(Boolean(initial.current))
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let alive = true
    fetch('/api/content', { headers: { accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (!alive || !isSiteState(data)) return
        // A local draft is newer than the published copy, so it wins in the studio.
        if (initial.current) return
        const publishedContent = normalizeContent({ ...defaultContent, ...data.content })
        const publishedTheme = normalizeTheme(data.theme)
        setState({ content: publishedContent, theme: admin.current ? publishedTheme : (visitorTheme.current ?? publishedTheme) })
      })
      .catch(() => null)
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    applyTheme(state.theme)
    if (admin.current) writeLocal(state)
    else if (themeTouched.current) writeVisitorTheme(state.theme)
    setRevision((r) => r + 1)
  }, [state, ready])

  const setContent = useCallback((updater: (draft: Content) => void) => {
    setState((current) => {
      const content = structuredClone(current.content)
      updater(content)
      return { ...current, content }
    })
  }, [])

  const setTheme = useCallback((updater: Partial<Theme> | ((draft: Theme) => Theme)) => {
    if (!admin.current) themeTouched.current = true
    setState((current) => ({
      ...current,
      theme: typeof updater === 'function' ? updater(structuredClone(current.theme)) : { ...current.theme, ...updater },
    }))
  }, [])

  const replaceState = useCallback((next: SiteState) => {
    setState({
      content: normalizeContent({ ...defaultContent, ...next.content }),
      theme: normalizeTheme(next.theme),
    })
  }, [])

  const reset = useCallback(() => setState({ content: structuredClone(defaultContent), theme: structuredClone(themes[0]) }), [])

  const clearLocal = useCallback(() => {
    try {
      localStorage.removeItem(LOCAL_KEY)
    } catch {
      // Ignore: the next save writes it again.
    }
  }, [])

  const saveRemote = useCallback(
    async () => {
      try {
        const response = await fetch('/api/content', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(state),
        })
        const body = (await response.json().catch(() => ({}))) as { error?: string }
        if (response.status === 401) return { ok: false, error: 'Your session has ended. Sign in again to publish.' }
        if (!response.ok) return { ok: false, error: body.error ?? `Save failed (${response.status}).` }
        return { ok: true }
      } catch {
        return { ok: false, error: 'Could not reach the server. Check the connection.' }
      }
    },
    [state],
  )

  const exportState = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `content-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }, [state])

  const value = useMemo<CmsValue>(
    () => ({ content: state.content, theme: state.theme, ready, revision, setContent, setTheme, replaceState, reset, saveRemote, exportState, clearLocal }),
    [state, ready, revision, setContent, setTheme, replaceState, reset, saveRemote, exportState, clearLocal],
  )

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>
}

export function useCms() {
  const value = useContext(CmsContext)
  if (!value) throw new Error('useCms must be used inside CmsProvider')
  return value
}
