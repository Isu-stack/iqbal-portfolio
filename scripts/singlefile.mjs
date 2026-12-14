// Turns dist-single/ into one self-contained portfolio.html: the script, the
// CSS and every image go inside the file, so it opens from a download with no
// network and no server.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

const dir = 'dist-single'
const out = 'portfolio.html'
let html = readFileSync(join(dir, 'single.html'), 'utf8')

const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
}

const dataUrl = (path) => `data:${mime[extname(path).toLowerCase()] ?? 'application/octet-stream'};base64,${readFileSync(path).toString('base64')}`
const rel = (tag, key) => new RegExp(`${key}="([^"]+)"`).exec(tag)?.[1]

// Stylesheet tags become <style> blocks.
html = html.replace(/<link[^>]*rel="stylesheet"[^>]*>/g, (tag) => {
  const href = rel(tag, 'href')
  if (!href) return tag
  try {
    return `<style>${readFileSync(join(dir, href.replace(/^\.?\//, '')), 'utf8')}</style>`
  } catch {
    return tag
  }
})

// Module preloads are pointless inside one file.
html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/g, '')

// The entry script becomes one inline classic script, so file:// works. It
// must run after #root exists, so it always goes at the end of the body.
let code = ''
html = html.replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g, (_tag, src) => {
  code += readFileSync(join(dir, src.replace(/^\.?\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script')
  return ''
})
if (!code) throw new Error('singlefile: no entry script found')
// A function, not a string: minified code holds $ patterns that replace()
// would expand into copies of the page.
html = html.replace('</body>', () => `    <script>${code}</script>\n  </body>`)

// Icons and photos from public/ still point at /name paths. Inline them.
const walk = (folder) =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })

const publicFiles = [
  ...walk(join(dir, 'images')),
  ...readdirSync(dir)
    .filter((name) => /\.(svg|png|ico|jpg)$/i.test(name))
    .map((name) => join(dir, name)),
]

for (const file of publicFiles) {
  const name = file.slice(dir.length + 1).split('\\').join('/')
  const url = dataUrl(file)
  html = html
    .split(`"/${name}"`)
    .join(`"${url}"`)
    .split(`'/${name}'`)
    .join(`'${url}'`)
    .split(`\`/${name}\``)
    .join(`\`${url}\``)
}

const leftovers = (html.match(/"\/(images|assets)\//g) ?? []).length
writeFileSync(out, html)
const kb = (html.length / 1024).toFixed(0)
console.log(`singlefile: wrote ${out} (${kb} KB, ${leftovers} external references left)`)
