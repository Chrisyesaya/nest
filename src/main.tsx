import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { hasServer } from './server/config'
import '@fontsource-variable/hanken-grotesk/index.css'
import './theme.css'

// Di GitHub Pages alamat dasarnya /nest/, di tempat lain /.
const base = import.meta.env.BASE_URL
const isDemoPath = /^demo(\/|$)/.test(location.pathname.slice(base.length))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={isDemoPath ? `${base}demo` : base}>
      <App isDemo={isDemoPath || !hasServer} />
    </BrowserRouter>
  </StrictMode>,
)
