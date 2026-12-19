import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { applySavedTheme } from './hooks/useTheme'
import './styles.css'

applySavedTheme()
// Installs new versions by itself and reloads the page when one is ready.
registerSW({ immediate: true })

// Ask the browser not to evict the data when the device runs low on space.
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
