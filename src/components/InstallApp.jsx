import { Download, Share } from 'lucide-react'
import { useEffect, useState } from 'react'

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(window.navigator.userAgent)
    || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
}

function isMobile() {
  return window.matchMedia('(max-width: 700px)').matches
}

export default function InstallApp() {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [showIOSHelp, setShowIOSHelp] = useState(false)
  const [installed, setInstalled] = useState(() => isStandalone())
  const [mobile, setMobile] = useState(() => isMobile())
  const iosDevice = isIOS()

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 700px)')
    const updateMobile = (event) => setMobile(event.matches)
    const onBeforeInstallPrompt = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
    }

    mediaQuery.addEventListener('change', updateMobile)
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      mediaQuery.removeEventListener('change', updateMobile)
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const installAvailable = Boolean(installPrompt) || iosDevice
  if (!mobile || installed || !installAvailable) return null

  const install = async () => {
    if (iosDevice && !installPrompt) {
      setShowIOSHelp(true)
      return
    }

    if (!installPrompt) return

    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === 'accepted') setInstalled(true)
      setInstallPrompt(null)
    } catch (error) {
      console.error('StockNest app installation prompt failed:', error)
      setInstallPrompt(null)
    }
  }

  return (
    <>
      <button className="pwa-install-button" type="button" onClick={install}>
        <Download size={16} aria-hidden="true" />
        <span>Install App</span>
      </button>
      {showIOSHelp && (
        <div className="pwa-install-backdrop" onClick={() => setShowIOSHelp(false)}>
          <section
            className="pwa-install-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="pwa-install-close"
              type="button"
              aria-label="Close installation instructions"
              onClick={() => setShowIOSHelp(false)}
            >
              ×
            </button>
            <span className="pwa-install-icon"><Share size={20} /></span>
            <h2 id="pwa-install-title">Add StockNest to your Home Screen</h2>
            <p>In Safari, tap <Share size={15} aria-label="Share" /> <strong>Share</strong>, then choose <strong>Add to Home Screen</strong>.</p>
            <button className="button button-primary button-full" type="button" onClick={() => setShowIOSHelp(false)}>
              Got it
            </button>
          </section>
        </div>
      )}
    </>
  )
}
