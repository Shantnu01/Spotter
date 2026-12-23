import ScrollTrigger from 'gsap/ScrollTrigger'
import { useEffect, useRef, useState } from 'react'

export interface NavItem {
  label: string
  href: string
}

export interface TokyoSkylineHeroProps {
  videoSrc?: string
  posterSrc?: string
  skylineSrc?: string
  title?: string
  scrollHint?: string
  brandMark?: string
  navItems?: NavItem[]
  hideNav?: boolean
  signature?: { name: string; url: string } | false
  scrubDistance?: number
  autoPlayLoop?: boolean
  lightTheme?: boolean
  className?: string
  style?: React.CSSProperties
}

const DEFAULT_VIDEO = '/media/hero-gym.webm'
const DEFAULT_POSTER = '/media/hero-gym.jpg'
const DEFAULT_NAV: NavItem[] = [
  { label: 'Editorial', href: '#top' },
  { label: 'Movements', href: '#movements' },
  { label: 'Studio', href: '/studio' },
]

const VIDEO_END = 0.78
const TEXT_START = 0.8
const TEXT_END = 0.93
const SKYLINE_START = 0.85
const SKYLINE_END = 0.96

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

export default function TokyoSkylineHero({
  videoSrc = DEFAULT_VIDEO,
  posterSrc = DEFAULT_POSTER,
  skylineSrc,
  title = 'PRECISION BUILT FOR STRENGTH.',
  scrollHint = 'SCROLL TO SCRUB',
  brandMark = 'SPOTTER',
  navItems = DEFAULT_NAV,
  hideNav = false,
  signature = false,
  scrubDistance = 1400,
  autoPlayLoop = false,
  lightTheme = false,
  className,
  style,
}: TokyoSkylineHeroProps) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const skylineRef = useRef<HTMLImageElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    const section = sectionRef.current
    if (!video || !section) return

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let duration = 0
    let rafId = 0
    let targetProgress = 0
    let currentProgress = 0
    let hasStartedScrolling = false
    let isSeeking = false
    let pendingTime: number | null = null
    let locked = false
    let lockedScrollY = 0
    let touchStartY = 0

    const onLoadedData = () => {
      duration = video.duration || 0
      setReady(true)
      if (reduceMotion && duration > 0) {
        video.currentTime = duration
      }
    }
    video.addEventListener('loadeddata', onLoadedData)

    const onSeeked = () => {
      isSeeking = false
      if (pendingTime !== null) {
        const t = pendingTime
        pendingTime = null
        isSeeking = true
        video.currentTime = t
      }
    }
    video.addEventListener('seeked', onSeeked)

    function seekTo(t: number) {
      if (isSeeking) {
        pendingTime = t
        return
      }
      isSeeking = true
      video!.currentTime = t
    }

    function engageLock() {
      if (locked || typeof document === 'undefined') return
      locked = true
      lockedScrollY = window.scrollY
      const b = document.body.style
      b.position = 'fixed'
      b.top = `-${lockedScrollY}px`
      b.left = '0'
      b.right = '0'
      b.width = '100%'
    }

    function releaseLock() {
      if (!locked || typeof document === 'undefined') return
      locked = false
      const y = lockedScrollY
      const b = document.body.style
      b.position = ''
      b.top = ''
      b.left = ''
      b.right = ''
      b.width = ''
      window.scrollTo(0, y)
      requestAnimationFrame(() => ScrollTrigger.refresh())
    }

    if (!reduceMotion && window.scrollY <= 4) {
      engageLock()
    } else if (reduceMotion) {
      targetProgress = 1
      currentProgress = 1
    }

    function addDelta(deltaY: number, isTouch = false): boolean {
      const effectiveDist = isTouch
        ? Math.min(scrubDistance, 420)
        : scrubDistance
      if (!locked) {
        if (window.scrollY <= 2 && deltaY < 0 && targetProgress > 0.05) {
          engageLock()
          targetProgress = clamp(targetProgress + deltaY / effectiveDist, 0, 1)
          return true
        }
        return false
      }

      if (targetProgress >= 0.995 && deltaY > 0) {
        releaseLock()
        return false
      }

      const next = clamp(targetProgress + deltaY / effectiveDist, 0, 1)
      targetProgress = next
      if (targetProgress > 0.001) hasStartedScrolling = true
      return true
    }

    const onWheel = (e: WheelEvent) => {
      if (addDelta(e.deltaY, false)) {
        e.preventDefault()
      }
    }

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0
    }
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchStartY
      const deltaY = touchStartY - y
      touchStartY = y
      if (addDelta(deltaY, true)) {
        e.preventDefault()
      }
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })

    function frame() {
      currentProgress += (targetProgress - currentProgress) * 0.18

      if (!autoPlayLoop && duration > 0) {
        const videoT = clamp(currentProgress / VIDEO_END, 0, 1)
        seekTo(videoT * duration)
      }

      if (titleRef.current) {
        const t = 1 - clamp(currentProgress / 0.35, 0, 1)
        titleRef.current.style.opacity = String(t)
        titleRef.current.style.transform = `translateY(${(1 - t) * -24}px) scale(${0.96 + t * 0.04})`
        titleRef.current.style.filter = `blur(${(1 - t) * 10}px)`
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = hasStartedScrolling ? '0' : '1'
      }
      if (brandRef.current) {
        const t = clamp(
          (currentProgress - TEXT_START) / (TEXT_END - TEXT_START),
          0,
          1,
        )
        brandRef.current.style.opacity = String(t)
        brandRef.current.style.transform = `translateY(${(1 - t) * 16}px) scale(${0.98 + t * 0.02})`
        brandRef.current.style.filter = `blur(${(1 - t) * 6}px)`
        brandRef.current.style.letterSpacing = `${(1 - t) * 0.25}em`
      }
      if (skylineRef.current) {
        const t = clamp(
          (currentProgress - SKYLINE_START) / (SKYLINE_END - SKYLINE_START),
          0,
          1,
        )
        skylineRef.current.style.opacity = String(t)
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${currentProgress})`
      }

      rafId = requestAnimationFrame(frame)
    }

    if (!reduceMotion) {
      rafId = requestAnimationFrame(frame)
    }

    return () => {
      video.removeEventListener('loadeddata', onLoadedData)
      video.removeEventListener('seeked', onSeeked)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      cancelAnimationFrame(rafId)
      releaseLock()
    }
  }, [scrubDistance])

  const bgCol = lightTheme ? '#EEF1DA' : '#0B0B0C'
  const textCol = '#FAF8F4'
  const accentCol = lightTheme ? '#F4A286' : '#C8B69E'

  return (
    <div
      ref={sectionRef}
      className={className}
      style={{
        position: 'relative',
        height: '100dvh',
        width: '100%',
        overflow: 'hidden',
        background: bgCol,
        ...style,
      }}
    >
      <video
        ref={videoRef}
        src={videoSrc}
        poster={posterSrc}
        autoPlay={autoPlayLoop}
        loop={autoPlayLoop}
        muted
        playsInline
        preload="auto"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: ready ? 1 : 0.6,
          transition: 'opacity 0.6s ease',
        }}
      />

      {/* Brand mark composing in at video end */}
      <div
        ref={brandRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 8%',
          textAlign: 'center',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        <span
          className="font-block"
          style={{
            fontSize: 'clamp(38px, 11vw, 165px)',
            lineHeight: 0.95,
            color: textCol,
          }}
        >
          {brandMark}
        </span>
      </div>

      {skylineSrc && (
        <img
          ref={skylineRef}
          src={skylineSrc}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0,
            pointerEvents: 'none',
            zIndex: 2,
          }}
        />
      )}

      {/* Editorial sunset vignette scrim */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(11,11,12,0.42), rgba(11,11,12,0.16) 45%, rgba(11,11,12,0.58))',
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      {/* Center Hero Title */}
      <div
        ref={titleRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 6%',
          textAlign: 'center',
          pointerEvents: 'none',
          zIndex: 3,
        }}
      >
        <span
          className="text-label-bold mb-4"
          style={{ color: accentCol }}
        >
          EXPERIMENTAL SCRUB HERO · 01 — ATHLETIC FORM LAB
        </span>
        <span
          className="font-block"
          style={{
            fontSize: 'clamp(26px, 6.8vw, 96px)',
            lineHeight: 0.92,
            color: textCol,
          }}
        >
          {title}
        </span>
      </div>

      {!hideNav && (
        <nav
          style={{
            position: 'absolute',
            top: 'clamp(14px, 3vh, 28px)',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 'clamp(14px, 2.5vw, 28px)',
            padding: 'clamp(8px, 1.4vw, 12px) clamp(18px, 3vw, 28px)',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.65)',
            backdropFilter: 'blur(16px) saturate(160%)',
            border: '1px solid rgba(11,11,12,0.12)',
            zIndex: 4,
          }}
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-bold uppercase tracking-[0.16em]"
              style={{ color: textCol, textDecoration: 'none' }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}

      {/* Scroll Hint */}
      <div
        ref={hintRef}
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 'clamp(28px, 6vh, 52px)',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          color: textCol,
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.26em',
          transition: 'opacity 0.4s ease',
          pointerEvents: 'none',
          zIndex: 4,
        }}
      >
        <span>{scrollHint}</span>
        <svg width="14" height="18" viewBox="0 0 14 18">
          <path
            d="M7 1 L7 17 M2 12 L7 17 L12 12"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Bottom scrub progress bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          background: 'rgba(11,11,12,0.12)',
          zIndex: 4,
        }}
      >
        <div
          ref={progressBarRef}
          style={{
            height: '100%',
            width: '100%',
            background: accentCol,
            transform: 'scaleX(0)',
            transformOrigin: 'left center',
          }}
        />
      </div>

      {signature && (
        <span
          style={{
            position: 'absolute',
            right: '24px',
            bottom: '18px',
            fontSize: '12px',
            color: textCol,
            opacity: 0.6,
            zIndex: 4,
          }}
        >
          by{' '}
          <a href={signature.url} target="_blank" rel="noopener noreferrer">
            {signature.name}
          </a>
        </span>
      )}
    </div>
  )
}
