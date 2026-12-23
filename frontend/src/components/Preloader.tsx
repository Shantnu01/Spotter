import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'

const PILLARS = ['IRON', 'DEPTH', 'FORM'] as const

export function Preloader() {
  const { isLight } = useTheme()
  const rootRef = useRef<HTMLDivElement>(null)
  const topShutterRef = useRef<HTMLDivElement>(null)
  const bottomShutterRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  // Direct DOM/SVG refs for butter-smooth 60fps GSAP animation (zero React re-renders)
  const fillTextRef = useRef<HTMLSpanElement>(null)
  const outerArcRef = useRef<SVGCircleElement>(null)
  const innerRingRef = useRef<SVGCircleElement>(null)
  const leftPlatesRef = useRef<SVGGElement>(null)
  const rightPlatesRef = useRef<SVGGElement>(null)
  const percentTextRef = useRef<HTMLSpanElement>(null)
  const pillarRefs = useRef<(HTMLSpanElement | null)[]>([])

  const [done, setDone] = useState(false)

  useEffect(() => {
    if (done) return
    const root = rootRef.current
    const topShutter = topShutterRef.current
    const bottomShutter = bottomShutterRef.current
    const stage = stageRef.current
    if (!root || !topShutter || !bottomShutter || !stage) return

    let cancelled = false
    let ctx: gsap.Context | null = null
    const counter = { val: 0 }
    const fillDuration = 2.1
    const fillEase = 'power1.inOut'

    const startAnimation = () => {
      if (cancelled) return
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => setDone(true),
        })

        // 1. Continuous GPU-interpolated liquid fill on SPOTTER wordmark
        if (fillTextRef.current) {
          tl.fromTo(
            fillTextRef.current,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: fillDuration,
              ease: fillEase,
            },
            0,
          )
        }

        // 2. Smoothly slide barbell weight plates inward onto the center axis
        if (leftPlatesRef.current) {
          tl.fromTo(
            leftPlatesRef.current,
            { x: -64 },
            { x: 0, duration: fillDuration, ease: fillEase },
            0,
          )
        }
        if (rightPlatesRef.current) {
          tl.fromTo(
            rightPlatesRef.current,
            { x: 64 },
            { x: 0, duration: fillDuration, ease: fillEase },
            0,
          )
        }

        // 3. Smooth optical protractor rotation & inner angle ring sweep
        if (outerArcRef.current) {
          tl.fromTo(
            outerArcRef.current,
            { rotation: 0, svgOrigin: '180 60' },
            { rotation: 180, svgOrigin: '180 60', duration: fillDuration, ease: fillEase },
            0,
          )
        }
        if (innerRingRef.current) {
          tl.fromTo(
            innerRingRef.current,
            { strokeDashoffset: 176 },
            { strokeDashoffset: 0, duration: fillDuration, ease: fillEase },
            0,
          )
        }

        // 4. Direct DOM counter & pillar cadence updates (zero React re-renders)
        tl.to(
          counter,
          {
            val: 100,
            duration: fillDuration,
            ease: fillEase,
            onUpdate: () => {
              const p = Math.round(counter.val)
              if (percentTextRef.current) {
                percentTextRef.current.textContent = String(p).padStart(2, '0')
              }
              const activeCount = p >= 75 ? 3 : p >= 35 ? 2 : 1
              pillarRefs.current.forEach((el, idx) => {
                if (!el) return
                el.style.opacity = idx < activeCount ? '1' : '0.25'
              })
            },
          },
          0,
        )

        // 5. Hold briefly at 100%, then split-shutter reveal
        tl.to(
          stage,
          {
            scale: 0.95,
            opacity: 0,
            duration: 0.35,
            ease: 'power2.in',
          },
          '+=0.12',
        )
          .to(
            topShutter,
            {
              yPercent: -100,
              duration: 0.72,
              ease: 'power4.inOut',
            },
            '-=0.06',
          )
          .to(
            bottomShutter,
            {
              yPercent: 100,
              duration: 0.72,
              ease: 'power4.inOut',
            },
            '<',
          )
      }, rootRef)
    }

    // Start immediately on next paint frame so 00% never stalls waiting on external fonts/network
    const rafId = requestAnimationFrame(startAnimation)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      ctx?.revert()
    }
  }, [done])

  if (done) return null

  const bgSurface = isLight
    ? 'bg-arch-grid-light bg-[#EEF1DA] text-[#0B0B0C]'
    : 'bg-arch-grid-dark bg-studio-glow bg-[#0B0B0C] text-[#F4F1EA]'
  const accentHex = isLight ? '#C45B3B' : '#C8B69E'
  const strokeCol = isLight ? 'rgba(11,11,12,0.22)' : 'rgba(244,241,234,0.22)'

  return (
    <div
      ref={rootRef}
      className="pointer-events-auto fixed inset-0 z-[120] overflow-hidden"
    >
      {/* Top & Bottom Split Shutters */}
      <div
        ref={topShutterRef}
        className={`absolute inset-x-0 top-0 h-1/2 border-b ${
          isLight ? 'border-[#0B0B0C]/10' : 'border-[#F4F1EA]/10'
        } ${bgSurface}`}
      />
      <div
        ref={bottomShutterRef}
        className={`absolute inset-x-0 bottom-0 h-1/2 border-t ${
          isLight ? 'border-[#0B0B0C]/10' : 'border-[#F4F1EA]/10'
        } ${bgSurface}`}
      />

      {/* Artistic Kinetic Stage */}
      <div
        ref={stageRef}
        className={`relative z-10 flex h-full w-full flex-col justify-between px-6 py-8 md:px-12 md:py-10 ${
          isLight ? 'text-[#0B0B0C]' : 'text-[#F4F1EA]'
        }`}
      >
        {/* Minimalist Top Bar */}
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.26em] opacity-70">
          <span>SPOTTER</span>
          <span style={{ color: accentHex }}>STRENGTH STUDIO</span>
        </div>

        {/* Centerpiece: Kinetic Barbell Fulcrum + Liquid-Filled Monumental Wordmark */}
        <div className="my-auto flex flex-col items-center justify-center text-center">
          {/* Optical Protractor & Sliding Barbell Plates SVG */}
          <svg
            viewBox="0 0 360 120"
            className="mb-4 h-20 w-64 sm:h-24 sm:w-80 md:mb-6"
            aria-hidden="true"
          >
            {/* Outer Protractor Arc */}
            <circle
              ref={outerArcRef}
              cx="180"
              cy="60"
              r="46"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.14"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            {/* Inner Precision Angle Ring */}
            <circle
              ref={innerRingRef}
              cx="180"
              cy="60"
              r="28"
              fill="none"
              stroke={accentHex}
              strokeOpacity="0.65"
              strokeWidth="1.5"
              strokeDasharray="176"
              strokeDashoffset="176"
              transform="rotate(-90 180 60)"
            />
            {/* Center Fulcrum Dot */}
            <circle cx="180" cy="60" r="3.5" fill={accentHex} />

            {/* Barbell Shaft */}
            <line
              x1="28"
              y1="60"
              x2="332"
              y2="60"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1.75"
            />

            {/* Left Sliding Weight Plates */}
            <g ref={leftPlatesRef}>
              <rect
                x="110"
                y="32"
                width="7"
                height="56"
                rx="2"
                fill="currentColor"
              />
              <rect
                x="98"
                y="38"
                width="6"
                height="44"
                rx="2"
                fill={accentHex}
              />
              <rect
                x="88"
                y="45"
                width="4"
                height="30"
                rx="1.5"
                fill="currentColor"
                fillOpacity="0.5"
              />
            </g>

            {/* Right Sliding Weight Plates */}
            <g ref={rightPlatesRef}>
              <rect
                x="243"
                y="32"
                width="7"
                height="56"
                rx="2"
                fill="currentColor"
              />
              <rect
                x="256"
                y="38"
                width="6"
                height="44"
                rx="2"
                fill={accentHex}
              />
              <rect
                x="268"
                y="45"
                width="4"
                height="30"
                rx="1.5"
                fill="currentColor"
                fillOpacity="0.5"
              />
            </g>
          </svg>

          {/* Hollow-to-Solid Liquid-Filled Wordmark */}
          <div className="relative inline-block select-none">
            <span
              className="font-block block text-[clamp(2.2rem,9.5vw,8.5rem)] leading-[0.88]"
              style={{
                color: 'transparent',
                WebkitTextStroke: `1.5px ${strokeCol}`,
              }}
            >
              SPOTTER
            </span>
            <span
              ref={fillTextRef}
              aria-hidden="true"
              className="font-block absolute inset-0 block will-change-[clip-path] text-[clamp(2.2rem,9.5vw,8.5rem)] leading-[0.88]"
              style={{
                clipPath: 'inset(100% 0% 0% 0%)',
                color: isLight ? '#0B0B0C' : '#F4F1EA',
              }}
            >
              SPOTTER
            </span>
          </div>
        </div>

        {/* Bottom Editorial Cadence & Monumental Counter */}
        <div className="flex items-end justify-between border-t border-current/12 pt-5">
          <div className="flex items-center gap-3 sm:gap-5">
            {PILLARS.map((word, idx) => (
              <span
                key={word}
                ref={(el) => {
                  pillarRefs.current[idx] = el
                }}
                className="font-mono-tabular text-xs font-bold tracking-[0.22em] transition-opacity duration-300"
                style={{
                  opacity: idx === 0 ? 1 : 0.25,
                  color: idx === 2 ? accentHex : 'currentColor',
                }}
              >
                {word}
              </span>
            ))}
          </div>

          <span className="font-block font-mono-tabular text-[clamp(2.2rem,5vw,4.25rem)] leading-none">
            <span ref={percentTextRef} className="inline-block min-w-[2ch] text-right">00</span>
            <span className="text-lg opacity-50 sm:text-2xl">%</span>
          </span>
        </div>
      </div>
    </div>
  )
}
