import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { WaterLink } from '../WaterButton'
import {
  SLIDE_PAPER_COLORS,
  createPaperBallThrowEngine,
  type PaperBallThrowEngine,
} from './crumpled-paper-reveal'

gsap.registerPlugin(ScrollTrigger)

export interface FeatureRevealTriggerRange {
  start?: string
  end?: string
}

export interface FeatureRevealTriggers {
  no?: FeatureRevealTriggerRange
  title?: FeatureRevealTriggerRange
  content?: FeatureRevealTriggerRange
  img?: FeatureRevealTriggerRange
}

export interface FeatureRevealProperty {
  image?: string
  imgClass?: string
  no?: string | number
  number?: string | number
  titleClass?: string
  title?: string
  subtitle?: string
  badge?: string
  ctaTo?: string
  ctaLabel?: string
  contentClass?: string
  paragraphs?: string[]
  triggers?: FeatureRevealTriggers
}

const defaultPropertiesData: FeatureRevealProperty[] = [
  {
    number: '01',
    no: '1',
    imgClass: 'img-1',
    titleClass: 'property-title-1',
    contentClass: 'property-content-1',
    title: 'Squats',
    image: '/media/squat.jpg',
    paragraphs: [
      'HIP CREASE BELOW PARALLEL. SPINE LOCKED UNDER HEAVY IRON.',
      'Verifies full competition depth on every descent—no half reps, no lumbar collapse.',
    ],
  },
  {
    number: '02',
    no: '2',
    imgClass: 'img-2',
    titleClass: 'property-title-2',
    contentClass: 'property-content-2',
    title: 'Push-ups',
    image: '/media/pushup.jpg',
    paragraphs: [
      'RIGID PLANK FROM CROWN TO HEEL. FULL CHEST-TO-FLOOR DRIVE.',
      'Enforces strict torso tension and clean elbow lockout so every rep earns its count.',
    ],
  },
]

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
}

interface HorizontalScrollCompProps {
  propertiesData?: FeatureRevealProperty[]
  bgColor?: string
  darkTheme?: boolean
  imageParallaxRange?: number
  cardGap?: number
}

const WAD_POSITIONS = [
  { x: 18, y: 74, rot: -24, scale: 1.05, path: 'M8,2 L17,4 L21,11 L16,19 L7,21 L2,14 L4,6 Z', crease: 'M5,7 L15,14 M11,3 L9,19' },
  { x: 46, y: 77, rot: 38, scale: 0.96, path: 'M6,1 L16,2 L22,9 L19,18 L10,20 L2,15 L1,7 Z', crease: 'M4,8 L18,12 M13,3 L8,18' },
  { x: 31, y: 65, rot: -62, scale: 1.02, path: 'M9,2 L19,5 L20,14 L13,20 L4,18 L1,10 L5,4 Z', crease: 'M6,6 L16,15 M15,5 L6,16' },
  { x: 58, y: 67, rot: 19, scale: 0.92, path: 'M5,2 L15,1 L21,8 L18,17 L9,21 L3,14 L2,6 Z', crease: 'M4,10 L17,9 M12,3 L10,18' },
  { x: 22, y: 54, rot: 74, scale: 0.98, path: 'M7,1 L18,4 L22,12 L15,19 L6,20 L1,12 L3,5 Z', crease: 'M5,9 L17,13 M11,2 L12,18' },
  { x: 44, y: 56, rot: -37, scale: 0.94, path: 'M8,2 L17,3 L21,10 L17,18 L8,21 L2,13 L4,6 Z', crease: 'M6,7 L16,16 M14,4 L7,17' },
  { x: 34, y: 45, rot: 112, scale: 0.9, path: 'M6,2 L16,3 L21,11 L15,19 L7,20 L2,12 L3,5 Z', crease: 'M5,8 L16,13 M12,3 L9,18' },
] as const

function HorizontalScrollComp({
  propertiesData = defaultPropertiesData,
  bgColor,
  darkTheme = false,
}: HorizontalScrollCompProps) {
  const uid = useId().replace(/:/g, '')
  const sectionId = `industries-${uid}`
  const glHostRef = useRef<HTMLDivElement>(null)
  const hoopRef = useRef<HTMLDivElement>(null)
  const binRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<PaperBallThrowEngine | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [thrownIndices, setThrownIndices] = useState<number[]>([])
  const [binPulse, setBinPulse] = useState(false)
  const [hoopSwish, setHoopSwish] = useState(false)
  const activeIdxRef = useRef(0)
  const thrownCountRef = useRef(0)
  const swishedIdxRef = useRef(-1)

  useEffect(() => {
    const section = document.getElementById(sectionId)
    const glHost = glHostRef.current
    if (!section) return

    const reducedMotion = prefersReducedMotion()
    let ro: ResizeObserver | null = null

    if (glHost && !reducedMotion && !darkTheme) {
      const cardEls = Array.from(
        section.querySelectorAll<HTMLElement>('.industry-card'),
      )
      const specs = propertiesData.map((p, idx) => ({
        paper: SLIDE_PAPER_COLORS[idx % SLIDE_PAPER_COLORS.length],
        number: p.number,
        badge: p.badge,
        subtitle: p.subtitle,
        title: p.title,
        paragraphs: p.paragraphs,
        image: p.image,
      }))
      const engine = createPaperBallThrowEngine(
        glHost,
        specs,
        cardEls,
        hoopRef.current,
        binRef.current,
      )
      engineRef.current = engine
      if (engine) {
        ro = new ResizeObserver(() => {
          const r = glHost.getBoundingClientRect()
          engine.resize(r.width, r.height, cardEls, hoopRef.current, binRef.current)
        })
        ro.observe(glHost)
      }
    }

    const ctx = gsap.context(() => {
      const pinEl = section.querySelector<HTMLElement>('.industry-pin')
      const totalCards = Math.max(1, propertiesData.length)
      if (!pinEl) return

      gsap.set(
        '.industry-img, .industry-no, .industry-title, .industry-content',
        { opacity: 1 },
      )

      if (reducedMotion || totalCards === 1) {
        ScrollTrigger.refresh()
        return
      }

      ScrollTrigger.create({
        trigger: pinEl,
        start: 'top top',
        end: () => `+=${Math.max(1, totalCards - 1) * window.innerHeight * 0.95}`,
        pin: true,
        scrub: 0.35,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        snap: {
          snapTo: 1 / Math.max(1, totalCards - 1),
          duration: { min: 0.22, max: 0.45 },
          delay: 0.16,
          ease: 'power2.out',
        },
        onUpdate: (self) => {
          const floatIdx = self.progress * Math.max(0, totalCards - 1)
          engineRef.current?.setProgress(floatIdx)

          // Reveal incoming slide underneath as soon as scroll starts (> 0.003)
          const baseIdx = Math.min(
            Math.max(0, totalCards - 2),
            Math.floor(floatIdx),
          )
          const localP = floatIdx - baseIdx
          const nextDomIdx =
            localP > 0.003
              ? Math.min(totalCards - 1, baseIdx + 1)
              : baseIdx

          if (nextDomIdx !== activeIdxRef.current) {
            activeIdxRef.current = nextDomIdx
            setActiveIndex(nextDomIdx)
          }

          // Trigger net swish as ball passes through the hoop (~0.80)
          if (localP >= 0.78 && localP <= 0.9 && swishedIdxRef.current !== baseIdx) {
            swishedIdxRef.current = baseIdx
            setHoopSwish(true)
            window.setTimeout(() => setHoopSwish(false), 320)
          } else if (localP < 0.65 && swishedIdxRef.current === baseIdx) {
            swishedIdxRef.current = -1
          }

          // Update wastebasket wad count as each ball lands inside (>= 0.92)
          const nextThrownCount = Math.min(
            Math.max(0, totalCards - 1),
            localP >= 0.92 ? baseIdx + 1 : baseIdx,
          )
          if (nextThrownCount !== thrownCountRef.current) {
            if (nextThrownCount > thrownCountRef.current) {
              setBinPulse(true)
              window.setTimeout(() => setBinPulse(false), 300)
            }
            thrownCountRef.current = nextThrownCount
            setThrownIndices(
              Array.from({ length: nextThrownCount }, (_, i) => i),
            )
          }
        },
      })

      requestAnimationFrame(() => ScrollTrigger.refresh())
    }, section)

    return () => {
      ctx.revert()
      ro?.disconnect()
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [propertiesData, sectionId, darkTheme])

  return (
    <section
      className={`relative z-10 w-full ${
        darkTheme ? 'text-[#F4F1EA]' : 'text-[#0B0B0C]'
      } ${bgColor ? '' : darkTheme ? 'bg-[#0E0E10]' : 'bg-crumpled-paper'}`}
      style={bgColor ? { backgroundColor: bgColor } : undefined}
      id={sectionId}
    >
      <div className="industry-pin relative h-[100dvh] w-full overflow-hidden">
        {propertiesData.map((property, index) => {
          const isActive = index === activeIndex
          const slideShade =
            bgColor ??
            (darkTheme
              ? '#0E0E10'
              : SLIDE_PAPER_COLORS[index % SLIDE_PAPER_COLORS.length])

          return (
            <div
              key={index}
              style={{
                backgroundColor: slideShade,
                zIndex: isActive ? 10 : 1,
                opacity: isActive ? 1 : 0,
                pointerEvents: isActive ? 'auto' : 'none',
              }}
              className={`industry-card ${
                darkTheme ? '' : 'bg-crumpled-paper'
              } absolute inset-0 flex h-[100dvh] w-full items-center justify-center`}
            >
              <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col justify-center gap-5 px-6 pt-20 pb-10 md:flex-row md:items-center md:gap-12 md:px-12 md:pt-20 md:pb-12">
                {/* Left Half: Editorial Image Frame */}
                <div
                  data-cursor="TRAIN"
                  className={`hfr-img-frame h-[34vh] w-full shrink-0 overflow-hidden rounded-2xl border md:h-[74vh] md:w-[46%] md:rounded-3xl ${
                    darkTheme
                      ? 'border-[rgba(244,241,234,0.16)] bg-[#141416]'
                      : 'border-[rgba(11,11,12,0.12)] bg-[#E4E9CB]'
                  }`}
                >
                  <img
                    src={property.image}
                    alt={property.title ?? `movement-img-${index + 1}`}
                    className={`industry-img h-full w-full object-cover opacity-100 industry-${property.imgClass} ${
                      darkTheme ? 'editorial-photo' : 'daylight-photo'
                    }`}
                    width={800}
                    height={1080}
                  />
                </div>

                {/* Right Half: Editorial Data Block */}
                <div className="flex min-w-0 w-full flex-col justify-center gap-3 md:w-[48%] md:gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4">
                    <p
                      className={`font-block font-mono-tabular text-[clamp(2.1rem,5.5vw,5.5rem)] leading-none opacity-100 industry-no industry-no-${property.no} ${
                        darkTheme ? 'text-[#C8B69E]' : 'text-[#C45B3B]'
                      }`}
                    >
                      {property.number}
                    </p>
                    {property.badge && (
                      <span
                        className={`hfr-badge font-mono-tabular shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] md:px-4 md:py-1.5 md:text-xs md:tracking-[0.14em] ${
                          darkTheme
                            ? 'border-[rgba(200,182,158,0.35)] bg-[#141416] text-[#C8B69E]'
                            : 'border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] text-[#0B0B0C]'
                        }`}
                      >
                        {property.badge}
                      </span>
                    )}
                  </div>

                  {property.subtitle && (
                    <p
                      className={`hfr-subtitle text-label-bold text-[11px] md:text-[13px] ${
                        darkTheme ? 'text-[#9E998E]' : 'text-[#0B0B0C]/65'
                      }`}
                    >
                      {property.subtitle}
                    </p>
                  )}

                  <div className="flex flex-col gap-2.5 md:gap-5">
                    <h3
                      className={`font-block text-[clamp(1.6rem,3.6vw,3.6rem)] leading-[1.04] opacity-100 industry-title ${
                        darkTheme ? 'text-[#F4F1EA]' : 'text-[#0B0B0C]'
                      } ${property.titleClass}`}
                    >
                      {property.title}
                    </h3>

                    <div className="space-y-2 md:space-y-4">
                      {(property.paragraphs ?? []).map((para, pIndex) => (
                        <p
                          key={pIndex}
                          className={`text-sm font-medium leading-relaxed opacity-100 industry-content md:text-[clamp(1.0625rem,1.2vw,1.25rem)] md:leading-[1.6] ${
                            darkTheme ? 'text-[#F4F1EA]/80' : 'text-[#0B0B0C]/80'
                          } ${property.contentClass}`}
                        >
                          {para}
                        </p>
                      ))}
                    </div>
                  </div>

                  {property.ctaTo && (
                    <div className="pt-1 md:pt-2">
                      <WaterLink
                        dataCursor="TRAIN"
                        to={property.ctaTo}
                        waterColor={darkTheme ? '#C8B69E' : '#C45B3B'}
                        className={`hfr-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-[11px] font-extrabold uppercase tracking-[0.18em] md:px-7 md:py-3.5 md:text-xs md:tracking-[0.2em] ${
                          darkTheme
                            ? 'bg-[#F4F1EA] text-[#0B0B0C]'
                            : 'bg-[#0B0B0C] text-[#EEF1DA]'
                        }`}
                      >
                        <span>{property.ctaLabel ?? 'TRAIN IN STUDIO'}</span>
                        <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                      </WaterLink>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {/* Three.js WebGL overlay for 3D crumpled paper ball & throw transitions */}
        <div
          ref={glHostRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30"
        />

        {/* Bottom-left architectural backboard + hoop above the translucent wire-mesh wastebasket */}
        {!darkTheme && (
          <div className="pointer-events-none absolute bottom-4 left-4 z-40 flex flex-col items-center gap-3 md:bottom-6 md:left-6">
            {/* Architectural Glass Backboard + Forged Rim + Braided Net */}
            <div
              ref={hoopRef}
              aria-hidden="true"
              className="relative flex flex-col items-center"
            >
              <svg
                viewBox="0 0 180 132"
                className="h-20 w-28 overflow-visible drop-shadow-[0_10px_18px_rgba(11,11,12,0.14)] md:h-24 md:w-32"
              >
                <defs>
                  <linearGradient id="glassBoard" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
                    <stop offset="50%" stopColor="rgba(238,241,218,0.24)" />
                    <stop offset="100%" stopColor="rgba(11,11,12,0.08)" />
                  </linearGradient>
                </defs>

                {/* Sharp-cornered tempered glass backboard */}
                <rect
                  x="16"
                  y="4"
                  width="148"
                  height="86"
                  fill="url(#glassBoard)"
                  stroke="rgba(11,11,12,0.45)"
                  strokeWidth="2.2"
                />
                {/* Corner steel gusset bolts */}
                <circle cx="24" cy="12" r="2.2" fill="rgba(11,11,12,0.45)" />
                <circle cx="156" cy="12" r="2.2" fill="rgba(11,11,12,0.45)" />
                <circle cx="24" cy="82" r="2.2" fill="rgba(11,11,12,0.45)" />
                <circle cx="156" cy="82" r="2.2" fill="rgba(11,11,12,0.45)" />

                {/* Official sharp inner shooter's box */}
                <rect
                  x="62"
                  y="32"
                  width="56"
                  height="40"
                  fill="none"
                  stroke="#C45B3B"
                  strokeWidth="2"
                />

                {/* Heavy steel rim mounting bracket */}
                <rect
                  x="76"
                  y="72"
                  width="28"
                  height="11"
                  fill="#141416"
                />

                {/* Back arc of rim */}
                <path
                  d="M42,84 A48,11 0 0,1 138,84"
                  fill="none"
                  stroke="#9C4328"
                  strokeWidth="3.5"
                />

                {/* Braided diamond basketball net (swishes when ball passes through) */}
                <g
                  className={`origin-[90px_84px] transition-transform duration-300 ${
                    hoopSwish ? 'scale-y-115 skew-x-6' : 'scale-y-100 skew-x-0'
                  }`}
                >
                  <path
                    d="M44,86 L55,126 M58,90 L65,127 M74,93 L77,128 M90,94 L90,128 M106,93 L103,128 M122,90 L115,127 M136,86 L125,126"
                    fill="none"
                    stroke="rgba(11,11,12,0.34)"
                    strokeWidth="1.25"
                  />
                  <path
                    d="M46,96 L62,110 L76,97 L90,111 L104,97 L118,110 L134,96 M50,110 L65,123 L78,111 L90,124 L102,111 L115,123 L130,110"
                    fill="none"
                    stroke="rgba(11,11,12,0.28)"
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Front heavy forged terracotta rim */}
                <path
                  d="M42,84 A48,11 0 0,0 138,84"
                  fill="none"
                  stroke="#C45B3B"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Translucent wire-mesh wastebasket catching balls below the hoop */}
            <div
              ref={binRef}
              aria-hidden="true"
              className={`transition-transform duration-300 ${
                binPulse ? 'scale-[1.06] -rotate-2' : 'scale-100 rotate-0'
              }`}
            >
              <svg
                viewBox="0 0 96 116"
                className="h-24 w-20 overflow-visible drop-shadow-[0_12px_18px_rgba(11,11,12,0.18)] md:h-28 md:w-24"
              >
              <defs>
                <linearGradient id="binBodyGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="rgba(11,11,12,0.10)" />
                  <stop offset="35%" stopColor="rgba(238,241,218,0.22)" />
                  <stop offset="70%" stopColor="rgba(246,248,235,0.34)" />
                  <stop offset="100%" stopColor="rgba(11,11,12,0.14)" />
                </linearGradient>
                <clipPath id="binInteriorClip">
                  <path d="M12,18 L84,18 L73,104 C73,108 23,108 23,104 Z" />
                </clipPath>
                <pattern
                  id="wireMesh"
                  width="10"
                  height="10"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M0,5 L5,0 L10,5 L5,10 Z"
                    fill="none"
                    stroke="rgba(11,11,12,0.14)"
                    strokeWidth="0.75"
                  />
                </pattern>
              </defs>

              {/* Soft floor contact shadow */}
              <ellipse
                cx="48"
                cy="108"
                rx="30"
                ry="5"
                fill="rgba(11,11,12,0.18)"
              />

              {/* Back rim & interior depth */}
              <ellipse
                cx="48"
                cy="18"
                rx="36"
                ry="7"
                fill="rgba(11,11,12,0.08)"
                stroke="rgba(11,11,12,0.32)"
                strokeWidth="1.4"
              />

              {/* Asymmetric crumpled paper wads piled inside */}
              <g clipPath="url(#binInteriorClip)">
                {thrownIndices.map((idx, order) => {
                  const wad = WAD_POSITIONS[order % WAD_POSITIONS.length]
                  const fill =
                    SLIDE_PAPER_COLORS[idx % SLIDE_PAPER_COLORS.length]
                  return (
                    <g
                      key={idx}
                      transform={`translate(${wad.x}, ${wad.y}) rotate(${wad.rot} 11 11) scale(${wad.scale})`}
                    >
                      <path
                        d={wad.path}
                        fill={fill}
                        stroke="rgba(11,11,12,0.34)"
                        strokeWidth="1.1"
                        strokeLinejoin="round"
                      />
                      <path
                        d={wad.crease}
                        fill="none"
                        stroke="rgba(11,11,12,0.22)"
                        strokeWidth="0.85"
                        strokeLinecap="round"
                      />
                    </g>
                  )
                })}
              </g>

              {/* Translucent wire-mesh body overlay */}
              <path
                d="M12,18 L84,18 L73,104 C73,108 23,108 23,104 Z"
                fill="url(#binBodyGrad)"
              />
              <path
                d="M12,18 L84,18 L73,104 C73,108 23,108 23,104 Z"
                fill="url(#wireMesh)"
              />

              {/* Vertical structural ribs & tapered edges */}
              <path
                d="M12,18 L23,104 M84,18 L73,104 M29,24 L34,106 M48,25 L48,107 M67,24 L62,106"
                fill="none"
                stroke="rgba(11,11,12,0.22)"
                strokeWidth="1"
              />

              {/* Weighted bottom rim */}
              <path
                d="M23,104 C23,108 73,108 73,104"
                fill="none"
                stroke="rgba(11,11,12,0.42)"
                strokeWidth="2"
              />

              {/* Front top lip */}
              <path
                d="M12,18 C12,24 84,24 84,18"
                fill="none"
                stroke="rgba(11,11,12,0.48)"
                strokeWidth="2.2"
              />
              </svg>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export interface HorizontalFeatureRevealProps {
  properties?: FeatureRevealProperty[]
  bgColor?: string
  darkTheme?: boolean
  imageParallaxRange?: number
  cardGap?: number
}

export default function HorizontalFeatureReveal({
  properties = defaultPropertiesData,
  bgColor,
  darkTheme = false,
  imageParallaxRange = 30,
  cardGap = 15,
}: HorizontalFeatureRevealProps) {
  return (
    <HorizontalScrollComp
      propertiesData={properties}
      bgColor={bgColor}
      darkTheme={darkTheme}
      imageParallaxRange={imageParallaxRange}
      cardGap={cardGap}
    />
  )
}
