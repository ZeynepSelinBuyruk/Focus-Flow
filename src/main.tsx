import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { isDemo } from './data/demo'
import { prepareSample } from './data/sample'
import { applyTheme } from './features/settings/preferences'
import './styles.css'

applyTheme()
if (isDemo) await prepareSample(Date.now())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
