import type { FontKey, Theme } from './types'

// Fonts that ship with the site. Each one is a variable font, so a theme only
// changes the family name, never loads a new file at runtime.
export const fonts: Record<FontKey, { label: string; css: string; kind: 'sans' | 'serif' | 'mono' }> = {
  bricolage: { label: 'Bricolage Grotesque', css: "'Bricolage Grotesque Variable', ui-sans-serif, sans-serif", kind: 'sans' },
  fraunces: { label: 'Fraunces', css: "'Fraunces Variable', Georgia, serif", kind: 'serif' },
  space: { label: 'Space Grotesk', css: "'Space Grotesk Variable', ui-sans-serif, sans-serif", kind: 'sans' },
  jetbrains: { label: 'JetBrains Mono', css: "'JetBrains Mono Variable', ui-monospace, monospace", kind: 'mono' },
  inter: { label: 'Inter', css: "'Inter Variable', ui-sans-serif, system-ui, sans-serif", kind: 'sans' },
}

export const fontOptions = Object.entries(fonts).map(([key, value]) => ({ key: key as FontKey, label: value.label }))

export const themes: Theme[] = [
  {
    preset: 'Paper',
    palette: {
      bg: '#f2efe9',
      surface: '#f8f6f1',
      surface2: '#e9e5dd',
      line: '#ddd8ce',
      lineStrong: '#c9c3b7',
      fg: '#141311',
      muted: '#6a665e',
      faint: '#6f6a60',
      accent: '#2f3bff',
    },
    displayFont: 'bricolage',
    bodyFont: 'inter',
    radius: 28,
    density: 'comfortable',
    hero: 'split',
    work: 'grid',
    nav: 'inline',
    grain: true,
  },
  {
    preset: 'Terminal',
    palette: {
      bg: '#0b0f0c',
      surface: '#111713',
      surface2: '#18211b',
      line: '#223027',
      lineStrong: '#33473a',
      fg: '#e6f2e8',
      muted: '#93a89a',
      faint: '#7d9484',
      accent: '#4ade80',
    },
    displayFont: 'jetbrains',
    bodyFont: 'jetbrains',
    radius: 4,
    density: 'compact',
    hero: 'poster',
    work: 'list',
    nav: 'pill',
    grain: false,
  },
  {
    preset: 'Editorial',
    palette: {
      bg: '#f7f3ec',
      surface: '#fffdf9',
      surface2: '#efe7db',
      line: '#e2d7c6',
      lineStrong: '#cbbaa2',
      fg: '#1d1a16',
      muted: '#6d6255',
      faint: '#766b5d',
      accent: '#9b2c2c',
    },
    displayFont: 'fraunces',
    bodyFont: 'inter',
    radius: 2,
    density: 'airy',
    hero: 'editorial',
    work: 'magazine',
    nav: 'centered',
    grain: true,
  },
  {
    preset: 'Blueprint',
    palette: {
      bg: '#eef3fb',
      surface: '#f8fbff',
      surface2: '#dde7f5',
      line: '#cbd9ec',
      lineStrong: '#a9c0dd',
      fg: '#0d1b2e',
      muted: '#4f6480',
      faint: '#5a6e88',
      accent: '#0f62d6',
    },
    displayFont: 'space',
    bodyFont: 'inter',
    radius: 0,
    density: 'compact',
    hero: 'split',
    work: 'grid',
    nav: 'inline',
    grain: false,
  },
  {
    preset: 'Studio',
    palette: {
      bg: '#f6f2ff',
      surface: '#fdfbff',
      surface2: '#ece4ff',
      line: '#e0d6f7',
      lineStrong: '#c7b6ee',
      fg: '#1c1430',
      muted: '#645882',
      faint: '#71668f',
      accent: '#7c3aed',
    },
    displayFont: 'bricolage',
    bodyFont: 'space',
    radius: 34,
    density: 'comfortable',
    hero: 'centered',
    work: 'magazine',
    nav: 'pill',
    grain: false,
  },
  {
    preset: 'Cinema',
    palette: {
      bg: '#15130f',
      surface: '#1d1a15',
      surface2: '#26221b',
      line: '#332d24',
      lineStrong: '#4a4133',
      fg: '#f6efe1',
      muted: '#b7aa93',
      faint: '#958a75',
      accent: '#e3a03c',
    },
    displayFont: 'fraunces',
    bodyFont: 'inter',
    radius: 18,
    density: 'airy',
    hero: 'poster',
    work: 'list',
    nav: 'centered',
    grain: true,
  },
]

export const themeByName = (preset: string) => themes.find((t) => t.preset === preset) ?? themes[0]

export const defaultTheme: Theme = structuredClone(themes[0])

/** Writes the active theme onto :root as CSS variables the Tailwind tokens read. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  const p = theme.palette
  const set = (name: string, value: string) => root.style.setProperty(name, value)
  set('--color-bg', p.bg)
  set('--color-surface', p.surface)
  set('--color-surface-2', p.surface2)
  set('--color-line', p.line)
  set('--color-line-strong', p.lineStrong)
  set('--color-fg', p.fg)
  set('--color-muted', p.muted)
  set('--color-faint', p.faint)
  set('--color-accent', p.accent)
  set('--font-display', fonts[theme.displayFont].css)
  set('--font-sans', fonts[theme.bodyFont].css)
  set('--radius-control', `${Math.max(2, theme.radius * 0.5).toFixed(1)}px`)
  set('--radius-card', `${theme.radius}px`)
  set('--radius-image', `${theme.radius * 1.2}px`)
  root.dataset.theme = theme.preset.toLowerCase()
  root.dataset.density = theme.density
  root.dataset.grain = theme.grain ? 'on' : 'off'
  root.style.colorScheme = isDark(p.bg) ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', p.bg)
}

function isDark(hex: string) {
  const value = hex.replace('#', '')
  const n = parseInt(value.length === 3 ? value.split('').map((c) => c + c).join('') : value, 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.45
}

export const densityScale = { compact: 0.72, comfortable: 1, airy: 1.3 } as const
