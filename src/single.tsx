import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import './styles.css'

// Entry for the downloadable single-file page. Hash routing works from file://.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router="hash" />
  </StrictMode>,
)
