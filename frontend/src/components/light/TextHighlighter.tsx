import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, type ReactNode } from 'react'

gsap.registerPlugin(ScrollTrigger)

type HighlightTone = 'amber' | 'terracotta' | 'olive'

const TONE_FILLS: Record<HighlightTone, string> = {
  amber: 'rgba(232, 188, 92, 0.56)',
  terracotta: 'rgba(208, 112, 82, 0.42)',
  olive: 'rgba(176, 182, 128, 0.52)',
}

interface TextHighlighterProps {
  children: ReactNode
  tone?: HighlightTone
  className?: string
  tilt?: number
}

/**
 * Editorial marker-stroke highlight rendered behind inline text with
 * mix-blend-mode: multiply and a scroll-triggered left-to-right draw-in.
 */
export function TextHighlighter({
  children,
  tone = 'amber',
  className = '',
  tilt = -0.8,
}: TextHighlighterProps) {
  const wrapRef = useRef<HTMLSpanElement>(null)
  const strokeRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const stroke = strokeRef.current
    if (!wrap || !stroke) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (reduced) {
      gsap.set(stroke, { scaleX: 1 })
      return
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        stroke,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.72,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 88%',
            once: true,
          },
        },
      )
    }, wrapRef)

    return () => ctx.revert()
  }, [])

  const fill = TONE_FILLS[tone]

  return (
    <span
      ref={wrapRef}
      className={`relative inline-block px-[0.22em] -mx-[0.08em] ${className}`}
    >
      <span
        ref={strokeRef}
        aria-hidden="true"
        style={{
          transform: `rotate(${tilt}deg)`,
          transformOrigin: 'left center',
          mixBlendMode: 'multiply',
        }}
        className="pointer-events-none absolute inset-x-0 top-[0.08em] bottom-[0.04em] z-0"
      >
        <svg
          viewBox="0 0 200 40"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          <path
            d="M3,8 C42,3 148,4 196,7 C199,14 198,28 195,34 C144,37 48,36 4,33 C1,25 1,14 3,8 Z"
            fill={fill}
          />
        </svg>
      </span>
      <span className="relative z-10">{children}</span>
    </span>
  )
}
