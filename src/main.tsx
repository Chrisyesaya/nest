import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { hasServer } from './server/config'
import '@fontsource-variable/hanken-grotesk/index.css'
import './theme.css'

const isDemoPath = /^\/demo(\/|$)/.test(location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={isDemoPath ? '/demo' : undefined}>
      <App isDemo={isDemoPath || !hasServer} />
    </BrowserRouter>
  </StrictMode>,
)
