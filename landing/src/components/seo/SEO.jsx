import { useEffect } from 'react'
import config from '../../config.js'

/**
 * landing/src/components/seo/SEO.jsx
 *
 * The page's `<head>`.
 *
 * Sets the document title and the standard social/SEO meta tags for the
 * lifetime of the calling page, and removes them on unmount. Renders
 * nothing.
 *
 * Why not `react-helmet-async`: the landing sets a handful of tags and
 * owns every page in the app. A ~60-line component avoids a dependency
 * (and the SSR setup that library wants). This is robust-computer's
 * pattern, and premier-tax's §13.2 records the same dependency for the
 * same reason — a dependency is only added when the reason is recorded.
 *
 * The prerender (`landing/scripts/prerender.mjs`) drives a real browser
 * through each route and writes the mounted HTML back to `dist/`, so
 * whatever this component puts in the head is what a crawler sees.
 */

const setMeta = (selector, attrs) => {
  let tag = document.head.querySelector(selector)
  if (!tag) {
    tag = document.createElement('meta')
    document.head.appendChild(tag)
  }
  for (const [key, value] of Object.entries(attrs)) {
    tag.setAttribute(key, value)
  }
  return tag
}

const removeMeta = (selector) => {
  document.head.querySelector(selector)?.remove()
}

export default function SEO({
  title,
  description = 'Grue — a command-line interface based personal website and portfolio.',
  path = '/',
  image = null,
  type = 'website',
  jsonLd = null,
}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | Grue` : 'Grue'
    const canonical = new URL(path, config.landingUrl).toString()

    document.title = fullTitle

    setMeta('meta[name="description"]', { name: 'description', content: description })
    setMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle })
    setMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    })
    setMeta('meta[property="og:type"]', { property: 'og:type', content: type })
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
    setMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: image ? 'summary_large_image' : 'summary',
    })
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle })
    setMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: description,
    })
    if (image) {
      setMeta('meta[property="og:image"]', { property: 'og:image', content: image })
      setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
    }

    let canonicalTag = document.head.querySelector('link[rel="canonical"]')
    if (!canonicalTag) {
      canonicalTag = document.createElement('link')
      canonicalTag.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalTag)
    }
    canonicalTag.setAttribute('href', canonical)

    let ldTag = null
    if (jsonLd) {
      ldTag = document.createElement('script')
      ldTag.type = 'application/ld+json'
      ldTag.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(ldTag)
    }

    return () => {
      removeMeta('meta[property="og:image"]')
      removeMeta('meta[name="twitter:image"]')
      ldTag?.remove()
    }
  }, [title, description, path, image, type, jsonLd])

  return null
}
