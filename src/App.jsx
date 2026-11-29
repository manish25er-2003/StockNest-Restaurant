import { BrowserRouter } from 'react-router-dom'
import { useEffect } from 'react'
import InstallApp from './components/InstallApp.jsx'
import MobileIntro from './components/MobileIntro.jsx'
import AppRoutes from './routes/AppRoutes.jsx'
import { DEMO_STORE_STORAGE_KEY, syncDemoStoreFromStorage } from './store/useDemoStore.js'

export default function App() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('StockNest service worker registration failed:', error)
    })
  }, [])

  useEffect(() => {
    const syncDemoState = (event) => {
      if (event.key !== DEMO_STORE_STORAGE_KEY || !event.newValue) return

      try {
        syncDemoStoreFromStorage(event.newValue)
      } catch (error) {
        console.error('Could not synchronize StockNest demo state between tabs:', error)
      }
    }

    window.addEventListener('storage', syncDemoState)
    return () => window.removeEventListener('storage', syncDemoState)
  }, [])

  return (
    <BrowserRouter>
      <InstallApp />
      <MobileIntro />
      <AppRoutes />
    </BrowserRouter>
  )
}
