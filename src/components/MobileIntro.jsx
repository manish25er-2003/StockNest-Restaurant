import { useEffect, useRef, useState } from 'react'

const INTRO_SEEN_KEY = 'stocknest.mobileIntroSeen.v1'
const BRAND = 'STOCKNEST'

function isFirstMobileVisit() {
  if (typeof window === 'undefined' || !window.matchMedia('(max-width: 700px)').matches) {
    return false
  }

  try {
    return window.localStorage.getItem(INTRO_SEEN_KEY) !== 'true'
  } catch {
    return false
  }
}

export default function MobileIntro() {
  const [isVisible, setIsVisible] = useState(isFirstMobileVisit)
  const [isRevealed, setIsRevealed] = useState(false)
  const [isIgnited, setIsIgnited] = useState(false)
  const [visibleLetters, setVisibleLetters] = useState(0)
  const [isBlooming, setIsBlooming] = useState(false)
  const [isSubtitleVisible, setIsSubtitleVisible] = useState(false)
  const [isProgressComplete, setIsProgressComplete] = useState(false)
  const [particles] = useState(() => Array.from({ length: 26 }, (_, index) => ({
    id: index,
    left: `${Math.random() * 100}%`,
    top: `${18 + Math.random() * 68}%`,
    delay: `${Math.random() * 2}s`,
    duration: `${2.2 + Math.random() * 2}s`,
  })))
  const completeRef = useRef(null)

  useEffect(() => {
    if (!isVisible) return undefined

    const timers = []
    let firstFrame
    let secondFrame
    let finished = false
    document.body.classList.add('sn-intro-active')

    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, 'true')
    } catch {
      // The intro still runs for this visit when persistent storage is unavailable.
    }

    const schedule = (callback, delay) => {
      const timer = window.setTimeout(callback, delay)
      timers.push(timer)
    }

    const complete = () => {
      if (finished) return
      finished = true
      timers.forEach(window.clearTimeout)
      setIsRevealed(true)
      document.body.classList.remove('sn-intro-active')
      schedule(() => setIsVisible(false), 1100)
    }
    completeRef.current = complete

    schedule(() => setIsIgnited(true), 50)
    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setIsProgressComplete(true))
    })
    BRAND.split('').forEach((_, index) => {
      schedule(() => setVisibleLetters(index + 1), 1100 + index * 70)
    })
    schedule(() => setIsBlooming(true), 1350)
    schedule(() => setIsSubtitleVisible(true), 1650)
    schedule(complete, 2950)

    return () => {
      timers.forEach(window.clearTimeout)
      window.cancelAnimationFrame(firstFrame)
      if (secondFrame !== undefined) window.cancelAnimationFrame(secondFrame)
      document.body.classList.remove('sn-intro-active')
      completeRef.current = null
    }
  }, [isVisible])

  if (!isVisible) return null

  return (
    <div
      className={`sn-intro${isRevealed ? ' is-revealed' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="StockNest Restaurant introduction"
    >
      <div className="sn-intro__curtain sn-intro__curtain--top" />
      <div className="sn-intro__curtain sn-intro__curtain--bottom" />

      <div className={`sn-intro__ignition${isIgnited ? ' is-ignited' : ''}`} />
      <div className={`sn-intro__flare${isIgnited ? ' is-streaking' : ''}`} />
      <div className={`sn-intro__bloom${isBlooming ? ' is-pulsing' : ''}`} />
      <div className={`sn-intro__seam${isRevealed ? ' is-slicing' : ''}`} />
      <div className="sn-intro__glow" />
      <div className="sn-intro__particles" aria-hidden="true">
        {particles.map((particle) => (
          <span
            className="sn-intro__particle"
            key={particle.id}
            style={{
              left: particle.left,
              top: particle.top,
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          />
        ))}
      </div>

      <div className="sn-intro__content">
        <div className="sn-intro__emblem-wrap">
          <svg
            className="sn-intro__emblem"
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="stocknest-intro-gold" x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" stopColor="#fff4c4" />
                <stop offset="48%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#8f6d14" />
              </linearGradient>
            </defs>
            <g className="sn-intro__astrolabe">
              <circle className="sn-intro__emblem-path" cx="60" cy="60" r="52" stroke="url(#stocknest-intro-gold)" strokeWidth="1" strokeDasharray="3 4" />
              <circle className="sn-intro__emblem-path" cx="60" cy="60" r="47" stroke="url(#stocknest-intro-gold)" strokeWidth="0.9" />
              <line className="sn-intro__emblem-path-delay" x1="60" y1="4" x2="60" y2="11" stroke="#f3e5ab" strokeWidth="1.3" />
              <line className="sn-intro__emblem-path-delay" x1="60" y1="109" x2="60" y2="116" stroke="#f3e5ab" strokeWidth="1.3" />
              <line className="sn-intro__emblem-path-delay" x1="4" y1="60" x2="11" y2="60" stroke="#f3e5ab" strokeWidth="1.3" />
              <line className="sn-intro__emblem-path-delay" x1="109" y1="60" x2="116" y2="60" stroke="#f3e5ab" strokeWidth="1.3" />
            </g>
            <path className="sn-intro__emblem-path" d="M60 15 L105 60 L60 105 L15 60 Z" stroke="url(#stocknest-intro-gold)" strokeWidth="1.15" />
            <path className="sn-intro__emblem-path-delay" d="M30 75 C30 51, 90 51, 90 75 Z" stroke="url(#stocknest-intro-gold)" strokeWidth="1.6" />
            <path className="sn-intro__emblem-path-delay" d="M24 81 L96 81" stroke="url(#stocknest-intro-gold)" strokeWidth="1.5" strokeLinecap="round" />
            <g className="sn-intro__flame-crest">
              <path className="sn-intro__emblem-path" d="M60 24 C67 36, 73 43, 60 52 C47 43, 53 36, 60 24 Z" stroke="url(#stocknest-intro-gold)" strokeWidth="1.6" fill="rgba(212,175,55,0.18)" />
            </g>
            <circle cx="60" cy="65" r="2.2" fill="#fff4c4" />
          </svg>
          <div className={`sn-intro__sweep${isBlooming ? ' is-active' : ''}`} />
        </div>

        <div className="sn-intro__brand-wrap">
          <h1 className="sn-intro__brand" aria-label="StockNest">
            {BRAND.split('').map((letter, index) => (
              <span className="sn-intro__letter-mask" key={`${letter}-${index}`}>
                <span className={`sn-intro__letter${index < visibleLetters ? ' is-visible' : ''}`}>
                  {letter}
                </span>
              </span>
            ))}
          </h1>
          <div className={`sn-intro__sweep sn-intro__text-sweep${isBlooming ? ' is-active' : ''}`} />
        </div>

        <div className="sn-intro__subtitle-row">
          <span className={`sn-intro__hairline${isSubtitleVisible ? ' is-expanded' : ''}`} />
          <p className={`sn-intro__subtitle${isSubtitleVisible ? ' is-visible' : ''}`}>
            RESTAURANT MANAGEMENT
          </p>
          <span className={`sn-intro__hairline${isSubtitleVisible ? ' is-expanded' : ''}`} />
        </div>

        <div className="sn-intro__progress">
          <span className={isProgressComplete ? 'is-complete' : ''} />
        </div>
      </div>

      <button
        className="sn-intro__skip"
        type="button"
        onClick={() => completeRef.current?.()}
      >
        Skip Intro <span aria-hidden="true">→</span>
      </button>
    </div>
  )
}
