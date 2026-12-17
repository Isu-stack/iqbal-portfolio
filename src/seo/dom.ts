import type { SeoHead } from './meta'

// Keep the document head in sync during client-side navigation. The Worker
// writes the same tags into the first response, so crawlers never depend on JS.

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!content) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function setCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.appendChild(element)
  }
  element.href = href
}

export function applySeo(seo: SeoHead) {
  document.title = seo.title
  setMeta('name', 'description', seo.description)
  setMeta('name', 'robots', seo.robots)
  setCanonical(seo.canonical)
  setMeta('property', 'og:type', seo.type)
  setMeta('property', 'og:site_name', seo.siteName)
  setMeta('property', 'og:title', seo.title)
  setMeta('property', 'og:description', seo.description)
  setMeta('property', 'og:url', seo.canonical)
  setMeta('property', 'og:image', seo.image)
  setMeta('property', 'og:image:alt', seo.imageAlt)
  setMeta('name', 'twitter:card', seo.image ? 'summary_large_image' : 'summary')
  setMeta('name', 'twitter:title', seo.title)
  setMeta('name', 'twitter:description', seo.description)
  setMeta('name', 'twitter:image', seo.image)

  for (const old of document.head.querySelectorAll('script[data-seo-jsonld]')) old.remove()
  for (const item of seo.jsonLd) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.seoJsonld = ''
    script.textContent = JSON.stringify(item)
    document.head.appendChild(script)
  }
}
