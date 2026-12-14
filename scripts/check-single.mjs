// Checks that portfolio.html runs as a plain page, not as an ES module:
// a classic script tag, no import/export, and no outside file references.
import { readFileSync, statSync } from 'node:fs'

const file = 'portfolio.html'
const html = readFileSync(file, 'utf8')
const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]

const problems = []
for (const [, attrs, code] of scripts) {
  if (/type="module"/.test(attrs)) problems.push('script tag is a module')
  try {
    new Function(code)
  } catch (error) {
    problems.push('script is not valid classic JS: ' + error.message)
  }
}

const rootAt = html.indexOf('<div id="root">')
const scriptAt = html.indexOf('<script')
if (scriptAt !== -1 && scriptAt < rootAt) problems.push('script runs before #root exists')

const outside = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1])
const cssUrls = [...html.matchAll(/url\((["']?)\/([^)"']+)\1\)/g)].map((m) => m[2])
const imports = /(^|[^\w.])import\s*[\s("']/.test(scripts.map((s) => s[2]).join('\n'))

console.log(
  JSON.stringify(
    {
      sizeKb: Math.round(statSync(file).size / 1024),
      scripts: scripts.length,
      scriptsAreClassic: scripts.every(([, attrs]) => !/type="module"/.test(attrs)),
      inlineImages: (html.match(/data:image\//g) ?? []).length,
      inlineFonts: (html.match(/data:font\//g) ?? []).length,
      outsideReferences: outside,
      outsideCssUrls: cssUrls,
      hasImportStatements: imports,
      problems,
    },
    null,
    2,
  ),
)
