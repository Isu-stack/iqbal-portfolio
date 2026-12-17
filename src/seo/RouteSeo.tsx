import { useEffect } from 'react'
import { useLocation } from 'react-router'

import { useCms } from '../cms/context'
import { applySeo } from './dom'
import { buildSeo } from './meta'

/** Updates title, description, canonical, social tags and JSON-LD on route change. */
export function RouteSeo({ hashRouter = false }: { hashRouter?: boolean }) {
  const { content } = useCms()
  const { pathname } = useLocation()

  useEffect(() => {
    const origin = window.location.origin.startsWith('http') ? window.location.origin : ''
    applySeo(buildSeo({ origin, path: pathname || '/', content, hashRouter }))
  }, [content, pathname, hashRouter])

  return null
}
