import { ArrowLeft, Check, Download, LogOut, RotateCcw, Save, Upload } from 'lucide-react'
import { useEffect, useState, type ChangeEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'

import { isSiteState, useCms } from '../../cms/context'
import { Button, Card, ColorField, Field, ImageField, ListField, Row, inputClass } from '../../cms/ui'
import { defaultProjectFallback } from '../../data/content'
import { fontOptions, themes } from '../../data/themes'
import type { CoreSectionId, Section, Theme } from '../../data/types'
import { cx } from '../lib/cx'

const tabs = [
  ['site', 'Site and hero'],
  ['sections', 'Sections'],
  ['projects', 'Work'],
  ['companies', 'Companies'],
  ['experience', 'Experience'],
  ['about', 'About'],
  ['credentials', 'Education and awards'],
  ['people', 'Skills and proof'],
  ['design', 'Design'],
  ['publish', 'Publish'],
] as const

type Tab = (typeof tabs)[number][0]

const confirmDelete = (message: string, action: () => void) => {
  if (window.confirm(message)) action()
}

const coreSectionIds: CoreSectionId[] = ['work', 'about', 'services', 'credentials', 'experience']
const isCustomSection = (section: Section) => !coreSectionIds.includes((section.kind ?? section.id) as CoreSectionId)

export function Admin() {
  const cms = useCms()
  const { content, theme, setContent, setTheme } = cms
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (tabs.some(([key]) => key === searchParams.get('tab')) ? searchParams.get('tab') : 'site') as Tab
  const setTab = (key: Tab) => {
    const next = new URLSearchParams(searchParams)
    if (key === 'site') next.delete('tab')
    else next.set('tab', key)
    setSearchParams(next, { replace: true })
  }
  const navigate = useNavigate()
  const [auth, setAuth] = useState<'checking' | 'in' | 'out'>('checking')

  useEffect(() => {
    let alive = true
    fetch('/api/auth/session', { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(async (res) => ((res.ok ? await res.json() : { authenticated: false }) as { authenticated?: boolean }))
      .then((data) => {
        if (alive) setAuth(data.authenticated ? 'in' : 'out')
      })
      .catch(() => {
        if (alive) setAuth('out')
      })
    return () => {
      alive = false
    }
  }, [])

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => null)
    navigate('/admin/login', { replace: true })
  }

  const move = <T,>(list: T[], from: number, by: number) => {
    const next = [...list]
    const to = from + by
    if (to < 0 || to >= next.length) return
    ;[next[from], next[to]] = [next[to], next[from]]
    return next
  }

  if (auth === 'checking') {
    return <div className="mx-auto flex min-h-screen max-w-[1400px] items-center justify-center px-5 text-[14px] text-muted">Checking access…</div>
  }
  if (auth === 'out') return <Navigate to="/admin/login" replace />

  return (
    <div className="mx-auto min-h-screen max-w-[1400px] px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
            <ArrowLeft className="size-3.5" /> Back to the site
          </Link>
          <h1 className="font-display mt-3 text-[40px] sm:text-[56px]">Content studio</h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
            Every word, image, section and colour on this site is editable here. Changes save as a draft in this browser, and Publish writes them to the
            live site.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-[12px] text-faint">Draft revision {cms.revision}</p>
          <Button onClick={logout}>
            <LogOut className="size-3.5" /> Sign out
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="flex flex-wrap gap-1.5 lg:sticky lg:top-24 lg:h-fit lg:flex-col">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => setTab(key)}
              className={cx(
                'rounded-[10px] px-3 py-2 text-left text-[13.5px] transition-colors',
                tab === key ? 'bg-fg text-bg' : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {tab === 'site' && (
            <section className="flex flex-col gap-4">
              <Card title="Identity" open>
                <div className="grid gap-3">
                  <Row>
                    <Field label="Name" value={content.site.name} onChange={(v) => setContent((d) => void (d.site.name = v))} />
                    <Field label="Role" value={content.site.role} onChange={(v) => setContent((d) => void (d.site.role = v))} />
                  </Row>
                  <Row>
                    <Field label="Location" value={content.site.location} onChange={(v) => setContent((d) => void (d.site.location = v))} />
                    <Field label="Timezone" value={content.site.timezone} onChange={(v) => setContent((d) => void (d.site.timezone = v))} />
                  </Row>
                  <Field label="Availability note" value={content.site.availabilityNote} onChange={(v) => setContent((d) => void (d.site.availabilityNote = v))} />
                  <label className="flex items-center gap-2 text-[13px] text-muted">
                    <input type="checkbox" checked={content.site.available} onChange={(e) => setContent((d) => void (d.site.available = e.target.checked))} />
                    Show as available for work
                  </label>
                  <Field label="Meta description" value={content.site.intro} multiline onChange={(v) => setContent((d) => void (d.site.intro = v))} />
                </div>
              </Card>

              <Card title="Hero" open>
                <div className="grid gap-3">
                  <Field label="Eyebrow" value={content.hero.eyebrow} onChange={(v) => setContent((d) => void (d.hero.eyebrow = v))} />
                  <ListField label="Headline lines" values={content.hero.headline} onChange={(v) => setContent((d) => void (d.hero.headline = v))} />
                  <Field label="Intro" value={content.hero.intro} multiline onChange={(v) => setContent((d) => void (d.hero.intro = v))} />
                  <Field label="Footnote" value={content.hero.note} onChange={(v) => setContent((d) => void (d.hero.note = v))} />
                  <Row>
                    <ImageField label="Portrait" value={content.hero.portrait} onChange={(v) => setContent((d) => void (d.hero.portrait = v))} />
                    <Field label="Portrait fallback" value={content.hero.portraitFallback} onChange={(v) => setContent((d) => void (d.hero.portraitFallback = v))} hint="A 3D avatar, shown if the portrait fails" />
                  </Row>
                </div>
              </Card>

              <Card title="Links and marquee">
                <div className="grid gap-3">
                  {content.site.socials.map((social, index) => (
                    <Row key={index}>
                      <Field label="Label" value={social.label} onChange={(v) => setContent((d) => void (d.site.socials[index].label = v))} />
                      <Field label="URL" value={social.href} onChange={(v) => setContent((d) => void (d.site.socials[index].href = v))} />
                      <Button
                        tone="danger"
                        onClick={() => {
                          if (window.confirm(`Remove the link “${social.label}”?`)) setContent((d) => void d.site.socials.splice(index, 1))
                        }}
                      >
                        Remove link
                      </Button>
                    </Row>
                  ))}
                  <Button onClick={() => setContent((d) => void d.site.socials.push({ label: 'New link', href: 'https://' }))}>+ Add social link</Button>
                  <ListField label="Marquee words" values={content.site.marquee} onChange={(v) => setContent((d) => void (d.site.marquee = v))} />
                </div>
              </Card>
            </section>
          )}

          {tab === 'sections' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="max-w-xl text-[13px] leading-relaxed text-muted">
                  Turn a section off, rename it, or move it. Add a custom section for extra text. The hero always stays first and the contact block always stays last.
                </p>
                <Button
                  tone="solid"
                  onClick={() =>
                    setContent((d) => {
                      let n = d.sections.length + 1
                      while (d.sections.some((section) => section.id === `custom-${n}`)) n++
                      d.sections.push({ id: `custom-${n}`, kind: 'custom', label: 'Custom', heading: 'New section', kicker: '', visible: true, body: [''] })
                    })
                  }
                >
                  + Add section
                </Button>
              </div>
              {content.sections.map((section, index) => (
                <Card
                  key={section.id}
                  title={`${index + 1}. ${section.label}`}
                  open
                  actions={
                    isCustomSection(section) ? (
                      <button
                        type="button"
                        aria-label="Delete section"
                        className="grid size-11 place-items-center rounded-lg text-faint hover:text-accent sm:size-9"
                        onClick={() => {
                          if (window.confirm(`Delete the section “${section.heading || section.label}”?`)) setContent((d) => void d.sections.splice(index, 1))
                        }}
                      >
                        ×
                      </button>
                    ) : undefined
                  }
                >
                  <div className="grid gap-3">
                    <Row>
                      <Field label="Menu label" value={section.label} onChange={(v) => setContent((d) => void (d.sections[index].label = v))} />
                      <Field label="Heading" value={section.heading} onChange={(v) => setContent((d) => void (d.sections[index].heading = v))} />
                    </Row>
                    <Field label="Kicker" value={section.kicker} multiline onChange={(v) => setContent((d) => void (d.sections[index].kicker = v))} />
                    {isCustomSection(section) && (
                      <ListField label="Paragraphs" values={section.body ?? []} onChange={(v) => setContent((d) => void (d.sections[index].body = v))} />
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-2 text-[13px] text-muted">
                        <input type="checkbox" checked={section.visible} onChange={(e) => setContent((d) => void (d.sections[index].visible = e.target.checked))} />
                        Visible
                      </label>
                      <Button onClick={() => setContent((d) => void (d.sections = move(d.sections, index, -1) ?? d.sections))}>↑ Move up</Button>
                      <Button onClick={() => setContent((d) => void (d.sections = move(d.sections, index, 1) ?? d.sections))}>↓ Move down</Button>
                    </div>
                  </div>
                </Card>
              ))}
            </section>
          )}

          {tab === 'projects' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] text-muted">{content.projects.length} entries. Each one gets a case page at /work/slug.</p>
                <Button
                  tone="solid"
                  onClick={() =>
                    setContent((d) =>
                      void d.projects.push({
                        slug: `entry-${d.projects.length + 1}`,
                        title: 'New entry',
                        companyId: '',
                        category: 'Category',
                        year: '2026',
                        cover: '',
                        fallback: defaultProjectFallback,
                        tint: '#eee9e0',
                        summary: '',
                        role: [],
                        deliverables: [],
                        body: [''],
                        size: 'small',
                        featured: true,
                      }),
                    )
                  }
                >
                  + Add work
                </Button>
              </div>
              {content.projects.map((project, index) => (
                <Card
                  key={index}
                  title={`${index + 1}. ${project.title}`}
                  actions={
                    <span className="flex gap-1">
                      <button type="button" aria-label="Move up" className="grid size-11 place-items-center rounded-lg text-faint hover:text-fg sm:size-9" onClick={() => setContent((d) => void (d.projects = move(d.projects, index, -1) ?? d.projects))}>
                        ↑
                      </button>
                      <button type="button" aria-label="Move down" className="grid size-11 place-items-center rounded-lg text-faint hover:text-fg sm:size-9" onClick={() => setContent((d) => void (d.projects = move(d.projects, index, 1) ?? d.projects))}>
                        ↓
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${project.title}`}
                        className="grid size-11 place-items-center rounded-lg text-faint hover:text-accent sm:size-9"
                        onClick={() => {
                          if (window.confirm(`Delete the work entry “${project.title}”?`)) setContent((d) => void d.projects.splice(index, 1))
                        }}
                      >
                        ×
                      </button>
                    </span>
                  }
                >
                  <div className="grid gap-3">
                    <Row cols={3}>
                      <Field label="Title" value={project.title} onChange={(v) => setContent((d) => void (d.projects[index].title = v))} />
                      <Field label="Slug" value={project.slug} onChange={(v) => setContent((d) => void (d.projects[index].slug = v.replace(/[^a-z0-9-]/gi, '-').toLowerCase()))} />
                      <Field label="Year" value={project.year} onChange={(v) => setContent((d) => void (d.projects[index].year = v))} />
                    </Row>
                    <Row>
                      <label className="block">
                        <span className="mb-1 block text-[12px] font-medium text-muted">Company</span>
                        <select
                          className={inputClass}
                          value={project.companyId}
                          onChange={(e) => setContent((d) => void (d.projects[index].companyId = e.target.value))}
                        >
                          <option value="">No company</option>
                          {content.companies.map((company) => (
                            <option key={company.id} value={company.id}>
                              {company.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Field label="Category" value={project.category} onChange={(v) => setContent((d) => void (d.projects[index].category = v))} />
                    </Row>
                    <Field label="Summary" value={project.summary} multiline onChange={(v) => setContent((d) => void (d.projects[index].summary = v))} />
                    <Row>
                      <ImageField label="Cover image" value={project.cover} onChange={(v) => setContent((d) => void (d.projects[index].cover = v))} />
                      <Field label="Own fallback photo" value={project.fallback} onChange={(v) => setContent((d) => void (d.projects[index].fallback = v))} hint="Matched to this subject" />
                    </Row>
                    <Row cols={3}>
                      <Field label="Tint" value={project.tint} onChange={(v) => setContent((d) => void (d.projects[index].tint = v))} />
                      <label className="block">
                        <span className="mb-1 block text-[12px] font-medium text-muted">Card size</span>
                        <select className={inputClass} value={project.size} onChange={(e) => setContent((d) => void (d.projects[index].size = e.target.value as 'large' | 'small'))}>
                          <option value="large">Large</option>
                          <option value="small">Small</option>
                        </select>
                      </label>
                      <label className="flex items-end gap-2 pb-2 text-[13px] text-muted">
                        <input type="checkbox" checked={project.featured} onChange={(e) => setContent((d) => void (d.projects[index].featured = e.target.checked))} />
                        Featured
                      </label>
                    </Row>
                    <ListField label="Role" values={project.role} onChange={(v) => setContent((d) => void (d.projects[index].role = v))} />
                    <ListField label="Deliverables" values={project.deliverables} onChange={(v) => setContent((d) => void (d.projects[index].deliverables = v))} />
                    <ListField label="Story paragraphs" values={project.body} onChange={(v) => setContent((d) => void (d.projects[index].body = v))} />
                    <Field label="External link" value={project.link ?? ''} onChange={(v) => setContent((d) => void (d.projects[index].link = v))} hint="Optional" />
                  </div>
                </Card>
              ))}
            </section>
          )}

          {tab === 'companies' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] text-muted">
                  {content.companies.length} companies. Each work entry picks one of these, so a company is edited once and updates every project under it.
                </p>
                <Button
                  tone="solid"
                  onClick={() =>
                    setContent((d) => {
                      let n = d.companies.length + 1
                      while (d.companies.some((company) => company.id === `company-${n}`)) n++
                      d.companies.push({ id: `company-${n}`, name: 'New company', sector: '', location: '', website: '', summary: '' })
                    })
                  }
                >
                  + Add company
                </Button>
              </div>
              {content.companies.map((company, index) => {
                const linked = content.projects.filter((project) => project.companyId === company.id).length
                return (
                  <Card
                    key={index}
                    title={`${index + 1}. ${company.name}`}
                    actions={
                      <button
                        type="button"
                        aria-label={`Delete ${company.name}`}
                        className="grid size-11 place-items-center rounded-lg text-faint hover:text-accent sm:size-9"
                        onClick={() => {
                          if (
                            !window.confirm(
                              `Delete the company “${company.name}”? ${linked} linked work ${linked === 1 ? 'entry' : 'entries'} will lose the company link.`,
                            )
                          )
                            return
                          setContent((d) => {
                            d.companies.splice(index, 1)
                            d.projects.forEach((project) => {
                              if (project.companyId === company.id) project.companyId = ''
                            })
                          })
                        }}
                      >
                        ×
                      </button>
                    }
                  >
                    <div className="grid gap-3">
                      <Row cols={3}>
                        <Field label="Name" value={company.name} onChange={(v) => setContent((d) => void (d.companies[index].name = v))} />
                        <Field
                          label="ID"
                          value={company.id}
                          onChange={(v) =>
                            setContent((d) => {
                              const nextId = v.replace(/[^a-z0-9-]/gi, '-').toLowerCase()
                              const oldId = d.companies[index].id
                              d.companies[index].id = nextId
                              d.projects.forEach((project) => {
                                if (project.companyId === oldId) project.companyId = nextId
                              })
                            })
                          }
                          hint="Used to link work entries"
                        />
                        <Field label="Sector" value={company.sector} onChange={(v) => setContent((d) => void (d.companies[index].sector = v))} />
                      </Row>
                      <Row>
                        <Field label="Location" value={company.location} onChange={(v) => setContent((d) => void (d.companies[index].location = v))} />
                        <Field label="Website" value={company.website ?? ''} onChange={(v) => setContent((d) => void (d.companies[index].website = v))} hint="Optional" />
                      </Row>
                      <Field label="Summary" value={company.summary} multiline onChange={(v) => setContent((d) => void (d.companies[index].summary = v))} />
                      <p className="text-[12px] text-faint">
                        {linked} work {linked === 1 ? 'entry' : 'entries'} linked. Deleting this company clears the link on those entries.
                      </p>
                    </div>
                  </Card>
                )
              })}
            </section>
          )}

          {tab === 'experience' && (
            <section className="flex flex-col gap-4">
              <Button
                onClick={() =>
                  setContent((d) =>
                    void d.experience.unshift({ period: '2026', title: 'New role', org: 'Company', place: 'City', summary: '', points: [''] }),
                  )
                }
              >
                + Add role
              </Button>
              {content.experience.map((item, index) => (
                <Card
                  key={index}
                  title={`${item.title} · ${item.org}`}
                  actions={
                    <span className="flex gap-1">
                      <button type="button" aria-label="Move up" className="grid size-11 place-items-center rounded-lg text-faint hover:text-fg sm:size-9" onClick={() => setContent((d) => void (d.experience = move(d.experience, index, -1) ?? d.experience))}>
                        ↑
                      </button>
                      <button type="button" aria-label="Move down" className="grid size-11 place-items-center rounded-lg text-faint hover:text-fg sm:size-9" onClick={() => setContent((d) => void (d.experience = move(d.experience, index, 1) ?? d.experience))}>
                        ↓
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        className="grid size-11 place-items-center rounded-lg text-faint hover:text-accent sm:size-9"
                        onClick={() => {
                          if (window.confirm(`Delete the role “${item.title}” at ${item.org}?`)) setContent((d) => void d.experience.splice(index, 1))
                        }}
                      >
                        ×
                      </button>
                    </span>
                  }
                >
                  <div className="grid gap-3">
                    <Row>
                      <Field label="Period" value={item.period} onChange={(v) => setContent((d) => void (d.experience[index].period = v))} />
                      <Field label="Place" value={item.place} onChange={(v) => setContent((d) => void (d.experience[index].place = v))} />
                    </Row>
                    <Row>
                      <Field label="Title" value={item.title} onChange={(v) => setContent((d) => void (d.experience[index].title = v))} />
                      <Field label="Organisation" value={item.org} onChange={(v) => setContent((d) => void (d.experience[index].org = v))} />
                    </Row>
                    <Field label="One-line summary" value={item.summary} onChange={(v) => setContent((d) => void (d.experience[index].summary = v))} />
                    <ListField label="What I did" values={item.points} onChange={(v) => setContent((d) => void (d.experience[index].points = v))} />
                  </div>
                </Card>
              ))}
            </section>
          )}

          {tab === 'about' && (
            <section className="flex flex-col gap-4">
              <Card title="About copy" open>
                <div className="grid gap-3">
                  <ListField label="Headline lines" values={content.about.headline} onChange={(v) => setContent((d) => void (d.about.headline = v))} />
                  <ListField label="Paragraphs" values={content.about.paragraphs} onChange={(v) => setContent((d) => void (d.about.paragraphs = v))} />
                </div>
              </Card>
              <Card title="Facts" open>
                <div className="grid gap-3">
                  {content.about.facts.map((fact, index) => (
                    <Row key={index}>
                      <Field label="Value" value={fact.value} onChange={(v) => setContent((d) => void (d.about.facts[index].value = v))} />
                      <Field label="Label" value={fact.label} onChange={(v) => setContent((d) => void (d.about.facts[index].label = v))} />
                      <Button tone="danger" onClick={() => confirmDelete('Remove this fact?', () => setContent((d) => void d.about.facts.splice(index, 1)))}>
                        Remove
                      </Button>
                    </Row>
                  ))}
                  <Button onClick={() => setContent((d) => void d.about.facts.push({ value: '0', label: 'New fact' }))}>+ Add fact</Button>
                </div>
              </Card>
              <Card title="Services">
                <div className="grid gap-4">
                  {content.services.map((service, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Field label="Title" value={service.title} onChange={(v) => setContent((d) => void (d.services[index].title = v))} />
                      <Field label="Body" value={service.body} multiline onChange={(v) => setContent((d) => void (d.services[index].body = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove the service “${service.title}”?`, () => setContent((d) => void d.services.splice(index, 1)))}>
                        Remove service
                      </Button>
                    </div>
                  ))}
                  <Button onClick={() => setContent((d) => void d.services.push({ title: 'New service', body: '' }))}>+ Add service</Button>
                </div>
              </Card>
            </section>
          )}

          {tab === 'credentials' && (
            <section className="flex flex-col gap-4">
              <Card title="Education" open>
                <div className="grid gap-3">
                  {content.education.map((item, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Row>
                        <Field label="Period" value={item.period} onChange={(v) => setContent((d) => void (d.education[index].period = v))} />
                        <Field label="School" value={item.school} onChange={(v) => setContent((d) => void (d.education[index].school = v))} />
                      </Row>
                      <Field label="Title" value={item.title} onChange={(v) => setContent((d) => void (d.education[index].title = v))} />
                      <Field label="Detail" value={item.detail} onChange={(v) => setContent((d) => void (d.education[index].detail = v))} />
                      <ListField label="Notes" values={item.points} onChange={(v) => setContent((d) => void (d.education[index].points = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove “${item.title}”?`, () => setContent((d) => void d.education.splice(index, 1)))}>
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button onClick={() => setContent((d) => void d.education.push({ period: '', title: '', school: '', detail: '', points: [] }))}>+ Add education</Button>
                </div>
              </Card>

              <Card title="Certifications" open>
                <div className="grid gap-3">
                  {content.certifications.map((cert, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Row>
                        <Field label="Name" value={cert.name} onChange={(v) => setContent((d) => void (d.certifications[index].name = v))} />
                        <Field label="Issuer" value={cert.issuer} onChange={(v) => setContent((d) => void (d.certifications[index].issuer = v))} />
                      </Row>
                      <Row>
                        <Field label="Period" value={cert.period} onChange={(v) => setContent((d) => void (d.certifications[index].period = v))} />
                        <Field label="Credential ID" value={cert.credential ?? ''} onChange={(v) => setContent((d) => void (d.certifications[index].credential = v))} />
                      </Row>
                      <Field label="Verify URL" value={cert.verify ?? ''} onChange={(v) => setContent((d) => void (d.certifications[index].verify = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove the certificate “${cert.name}”?`, () => setContent((d) => void d.certifications.splice(index, 1)))}>
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button onClick={() => setContent((d) => void d.certifications.push({ name: 'New certificate', issuer: '', period: '' }))}>+ Add certificate</Button>
                </div>
              </Card>

              <Card title="Honors">
                <div className="grid gap-3">
                  {content.honors.map((honor, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Row>
                        <Field label="Year" value={honor.year} onChange={(v) => setContent((d) => void (d.honors[index].year = v))} />
                        <Field label="Title" value={honor.title} onChange={(v) => setContent((d) => void (d.honors[index].title = v))} />
                      </Row>
                      <Field label="Detail" value={honor.detail} onChange={(v) => setContent((d) => void (d.honors[index].detail = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove the honor “${honor.title}”?`, () => setContent((d) => void d.honors.splice(index, 1)))}>
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button onClick={() => setContent((d) => void d.honors.push({ year: '', title: '', detail: '' }))}>+ Add honor</Button>
                </div>
              </Card>
            </section>
          )}

          {tab === 'people' && (
            <section className="flex flex-col gap-4">
              <Card title="Skills" open>
                <div className="grid gap-3">
                  {content.skills.map((group, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Field label="Group" value={group.title} onChange={(v) => setContent((d) => void (d.skills[index].title = v))} />
                      <ListField label="Items" values={group.items} onChange={(v) => setContent((d) => void (d.skills[index].items = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove the skill group “${group.title}”?`, () => setContent((d) => void d.skills.splice(index, 1)))}>
                        Remove group
                      </Button>
                    </div>
                  ))}
                  <Button onClick={() => setContent((d) => void d.skills.push({ title: 'New group', items: [] }))}>+ Add group</Button>
                </div>
              </Card>

              <Card title="Languages">
                <div className="grid gap-3">
                  {content.languages.map((language, index) => (
                    <Row key={index}>
                      <Field label="Language" value={language.name} onChange={(v) => setContent((d) => void (d.languages[index].name = v))} />
                      <Field label="Level" value={language.level} onChange={(v) => setContent((d) => void (d.languages[index].level = v))} />
                      <Field label="Note" value={language.note ?? ''} onChange={(v) => setContent((d) => void (d.languages[index].note = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove “${language.name}”?`, () => setContent((d) => void d.languages.splice(index, 1)))}>
                        Remove
                      </Button>
                    </Row>
                  ))}
                  <Button onClick={() => setContent((d) => void d.languages.push({ name: 'New language', level: '', note: '' }))}>+ Add language</Button>
                </div>
              </Card>

              <Card title="Volunteering">
                <div className="grid gap-3">
                  {content.volunteering.map((item, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Row>
                        <Field label="Role" value={item.role} onChange={(v) => setContent((d) => void (d.volunteering[index].role = v))} />
                        <Field label="Organisation" value={item.org} onChange={(v) => setContent((d) => void (d.volunteering[index].org = v))} />
                      </Row>
                      <Field label="Period" value={item.period} onChange={(v) => setContent((d) => void (d.volunteering[index].period = v))} />
                      <ListField label="Points" values={item.points} onChange={(v) => setContent((d) => void (d.volunteering[index].points = v))} />
                      <Button tone="danger" onClick={() => confirmDelete(`Remove “${item.role}” at ${item.org}?`, () => setContent((d) => void d.volunteering.splice(index, 1)))}>
                        Remove volunteering
                      </Button>
                    </div>
                  ))}
                  <Button
                    onClick={() =>
                      setContent((d) => void d.volunteering.push({ role: 'New role', org: '', period: '', points: [''] }))
                    }
                  >
                    + Add volunteering
                  </Button>
                </div>
              </Card>

              <Card title="Recommendations">
                <div className="grid gap-3">
                  {content.recommendations.map((item, index) => (
                    <div key={index} className="grid gap-2 rounded-[10px] border border-line p-3">
                      <Field label="Quote" value={item.quote} multiline onChange={(v) => setContent((d) => void (d.recommendations[index].quote = v))} />
                      <Row>
                        <Field label="Name" value={item.name} onChange={(v) => setContent((d) => void (d.recommendations[index].name = v))} />
                        <Field label="Role" value={item.role} onChange={(v) => setContent((d) => void (d.recommendations[index].role = v))} />
                      </Row>
                      <Button tone="danger" onClick={() => confirmDelete(`Remove the recommendation from ${item.name}?`, () => setContent((d) => void d.recommendations.splice(index, 1)))}>
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button onClick={() => setContent((d) => void d.recommendations.push({ quote: '', name: '', role: '' }))}>+ Add recommendation</Button>
                </div>
              </Card>

              <Card title="Contact block">
                <div className="grid gap-3">
                  <Field label="Heading" value={content.contact.heading} onChange={(v) => setContent((d) => void (d.contact.heading = v))} />
                  <Field label="Note" value={content.contact.note} onChange={(v) => setContent((d) => void (d.contact.note = v))} />
                  <Field label="Success message" value={content.contact.success} onChange={(v) => setContent((d) => void (d.contact.success = v))} />
                </div>
              </Card>
            </section>
          )}

          {tab === 'design' && (
            <section className="flex flex-col gap-4">
              <Card title="Theme presets" open>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {themes.map((preset) => (
                    <button
                      key={preset.preset}
                      type="button"
                      onClick={() => setTheme(structuredClone(preset))}
                      className={cx('rounded-[12px] border p-3 text-left transition-colors', theme.preset === preset.preset ? 'border-accent' : 'border-line hover:border-fg')}
                      style={{ background: preset.palette.bg, color: preset.palette.fg }}
                    >
                      <span className="flex items-center justify-between text-[13px] font-medium">
                        {preset.preset}
                        {theme.preset === preset.preset && <Check className="size-3.5" />}
                      </span>
                      <span className="mt-1 block text-[11px]" style={{ color: preset.palette.muted }}>
                        {preset.hero} hero · {preset.work} work · {preset.density}
                      </span>
                      <span className="mt-3 flex gap-1">
                        {[preset.palette.fg, preset.palette.accent, preset.palette.surface2, preset.palette.line].map((color) => (
                          <span key={color} className="size-5 rounded-full" style={{ background: color }} />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>
              </Card>

              <Card title="Colours" open>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {(Object.keys(theme.palette) as Array<keyof Theme['palette']>).map((key) => (
                    <ColorField key={key} label={key} value={theme.palette[key]} onChange={(v) => setTheme((d) => ({ ...d, palette: { ...d.palette, [key]: v } }))} />
                  ))}
                </div>
              </Card>

              <Card title="Type" open>
                <Row>
                  <label className="block">
                    <span className="mb-1 block text-[12px] font-medium text-muted">Display font</span>
                    <select className={inputClass} value={theme.displayFont} onChange={(e) => setTheme({ displayFont: e.target.value as Theme['displayFont'] })}>
                      {fontOptions.map((font) => (
                        <option key={font.key} value={font.key}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[12px] font-medium text-muted">Body font</span>
                    <select className={inputClass} value={theme.bodyFont} onChange={(e) => setTheme({ bodyFont: e.target.value as Theme['bodyFont'] })}>
                      {fontOptions.map((font) => (
                        <option key={font.key} value={font.key}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </Row>
                <div className="mt-4">
                  <span className="text-[12px] font-medium text-muted">Corner radius: {theme.radius}px</span>
                  <input type="range" min={0} max={48} step={2} value={theme.radius} onChange={(e) => setTheme({ radius: Number(e.target.value) })} className="mt-2 w-full accent-[var(--color-fg)]" />
                </div>
              </Card>

              <Card title="Layout" open>
                <div className="grid gap-4">
                  {(
                    [
                      ['hero', ['split', 'centered', 'poster', 'editorial']],
                      ['work', ['grid', 'list', 'magazine']],
                      ['nav', ['inline', 'centered', 'pill']],
                      ['density', ['compact', 'comfortable', 'airy']],
                    ] as const
                  ).map(([key, options]) => (
                    <div key={key}>
                      <p className="mb-1 text-[12px] font-medium capitalize text-muted">{key}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setTheme({ [key]: option } as Partial<Theme>)}
                            className={cx(
                              'rounded-[9px] border px-3 py-1.5 text-[12.5px] capitalize transition-colors',
                              theme[key] === option ? 'border-fg bg-fg text-bg' : 'border-line-strong text-muted hover:border-fg hover:text-fg',
                            )}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <label className="flex items-center gap-2 text-[13px] text-muted">
                    <input type="checkbox" checked={theme.grain} onChange={(e) => setTheme({ grain: e.target.checked })} />
                    Film grain over the hero
                  </label>
                </div>
              </Card>
            </section>
          )}

          {tab === 'publish' && <Publish />}
        </div>
      </div>
    </div>
  )
}

function Publish() {
  const { saveRemote, exportState, replaceState, reset, clearLocal } = useCms()
  const [status, setStatus] = useState<{ tone: 'ok' | 'error' | 'idle'; text: string }>({ tone: 'idle', text: '' })
  const [busy, setBusy] = useState(false)

  async function publish() {
    setBusy(true)
    setStatus({ tone: 'idle', text: 'Saving…' })
    const result = await saveRemote()
    setStatus(result.ok ? { tone: 'ok', text: 'Published. The live site now serves this content.' } : { tone: 'error', text: result.error ?? 'Save failed.' })
    setBusy(false)
  }

  function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!isSiteState(parsed)) throw new Error('That file is not a content export.')
        replaceState(parsed)
        setStatus({ tone: 'ok', text: 'Content loaded from the file. Publish it to go live.' })
      } catch (error) {
        setStatus({ tone: 'error', text: error instanceof Error ? error.message : 'Could not read the file.' })
      }
    }
    reader.readAsText(file)
  }

  return (
    <section className="flex flex-col gap-4">
      <Card title="Publish to the live site" open>
        <div className="grid gap-3">
          <p className="text-[13px] leading-relaxed text-muted">
            Publishing writes your content to the site’s own storage on Cloudflare, so every visitor sees it. It uses your signed-in admin session; the session
            ends after 8 hours or when you sign out.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button tone="solid" onClick={publish}>
              <Save className="size-3.5" /> {busy ? 'Publishing…' : 'Publish'}
            </Button>
            <Button onClick={exportState}>
              <Download className="size-3.5" /> Export JSON
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-line-strong px-3 py-2 text-[13px] font-medium text-muted hover:border-fg hover:text-fg">
              <Upload className="size-3.5" /> Import JSON
              <input type="file" accept="application/json" className="hidden" onChange={importFile} />
            </label>
          </div>
          {status.text && (
            <p role={status.tone === 'error' ? 'alert' : 'status'} aria-live="polite" className={cx('text-[13px]', status.tone === 'error' ? 'text-accent' : 'text-muted')}>
              {status.text}
            </p>
          )}
        </div>
      </Card>

      <Card title="Local draft">
        <p className="text-[13px] leading-relaxed text-muted">
          Every edit also saves to this browser as a draft, so a refresh never loses work. The draft wins over the published copy on this device. Export the
          JSON to keep a backup or move the draft to another computer.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            tone="danger"
            onClick={() => {
              clearLocal()
              setStatus({ tone: 'ok', text: 'Local draft cleared. Reload the page to see the published version.' })
            }}
          >
            Clear local draft
          </Button>
          <Button
            onClick={() => {
              if (!window.confirm('Reset every field and colour to the defaults? The local draft is replaced.')) return
              reset()
              setStatus({ tone: 'ok', text: 'Defaults restored in this browser.' })
            }}
          >
            <RotateCcw className="size-3.5" /> Reset to defaults
          </Button>
        </div>
      </Card>
    </section>
  )
}
