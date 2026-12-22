import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useId, type CSSProperties } from 'react'
import { WaterLink } from '../WaterButton'

gsap.registerPlugin(ScrollTrigger, SplitText)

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

function HorizontalScrollComp({
  propertiesData = defaultPropertiesData,
  bgColor,
  darkTheme = false,
  cardGap = 15,
}: HorizontalScrollCompProps) {
  const uid = useId().replace(/:/g, '')
  const sectionId = `industries-${uid}`

  useEffect(() => {
    const section = document.getElementById(sectionId)
    if (!section) return

    const ctx = gsap.context(() => {
      const reducedMotion = prefersReducedMotion()

      const pinEl = section.querySelector<HTMLElement>('.industry-pin')
      const container = section.querySelector<HTMLElement>('.industry-container')
      if (!pinEl || !container) return

      gsap.set(
        '.industry-img, .industry-no, .industry-title, .industry-content',
        { opacity: 1 },
      )

      const getScrollDist = () => {
        const pad = window.innerWidth < 768 ? 32 : 120
        return Math.max(300, container.scrollWidth - window.innerWidth + pad)
      }

      const horizontalTween = gsap.to(container, {
        x: () => -getScrollDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: pinEl,
          start: 'top top',
          end: () => `+=${getScrollDist()}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })

      if (reducedMotion) {
        ScrollTrigger.refresh()
        return
      }

      const cards = section.querySelectorAll<HTMLElement>('.industry-card')

      cards.forEach((card, i) => {
        const triggerConfig =
          i === 0
            ? {
                trigger: pinEl,
                start: 'top 65%',
                once: true,
              }
            : {
                trigger: card,
                containerAnimation: horizontalTween,
                start: 'left 82%',
                once: true,
              }

        const noEl = card.querySelector(`[class*="industry-no-"]`)
        if (noEl) {
          const splitNo = new SplitText(noEl, {
            type: 'chars,lines',
            mask: 'lines',
          })

          gsap.from(splitNo.chars, {
            y: 110,
            rotate: 8,
            stagger: 0.07,
            duration: 0.65,
            ease: 'power2.out',
            scrollTrigger: triggerConfig,
          })
        }

        const titleEl = card.querySelector(`[class*="property-title-"]`)
        if (titleEl) {
          const titleLines = new SplitText(titleEl, {
            type: 'lines',
            mask: 'lines',
          })

          gsap.set(titleEl, { lineHeight: 1.1 })
          gsap.set(titleLines.lines, { lineHeight: 1.1 })

          gsap.from(titleLines.lines, {
            yPercent: 100,
            stagger: 0.08,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: triggerConfig,
          })
        }

        const contentEls = card.querySelectorAll(`[class*="property-content-"]`)
        contentEls.forEach((contentEl) => {
          const contentLines = new SplitText(contentEl, {
            type: 'lines',
            mask: 'lines',
          })

          gsap.from(contentLines.lines, {
            yPercent: 100,
            stagger: 0.06,
            delay: 0.12,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: triggerConfig,
          })
        })

        const propertyImgs = card.querySelectorAll(`[class*="industry-img-"]`)
        propertyImgs.forEach((propertyImg) => {
          gsap.fromTo(
            propertyImg,
            { xPercent: -14 },
            {
              xPercent: 0,
              ease: 'none',
              scrollTrigger:
                i === 0
                  ? {
                      trigger: pinEl,
                      start: 'top bottom',
                      end: 'top top',
                      scrub: true,
                    }
                  : {
                      trigger: card,
                      containerAnimation: horizontalTween,
                      start: 'left right',
                      end: 'right left',
                      scrub: true,
                    },
            },
          )
        })
      })

      requestAnimationFrame(() => ScrollTrigger.refresh())
    }, section)

    return () => ctx.revert()
  }, [propertiesData, sectionId])

  return (
    <section
      className={`relative z-10 w-full ${
        darkTheme ? 'text-[#F4F1EA]' : 'text-[#0B0B0C]'
      } ${bgColor ? '' : darkTheme ? 'bg-[#0E0E10]' : 'bg-[#FAF8F4]'}`}
      style={bgColor ? { backgroundColor: bgColor } : undefined}
      id={sectionId}
    >
      <div className="industry-pin flex h-[100dvh] w-full items-center overflow-hidden">
        <div
          className="industry-container flex w-fit flex-nowrap gap-(--card-gap) pl-[5vw] md:pl-[6vw]"
          style={
            { '--card-gap': `${cardGap}vw` } as CSSProperties &
              Record<`--${string}`, string>
          }
        >
          {propertiesData.map((property, index) => (
            <div
              key={index}
              className="industry-card flex h-[100dvh] w-[88vw] shrink-0 flex-col justify-center gap-4 py-16 md:w-[84vw] md:flex-row md:items-center md:gap-[5vw] md:py-0"
            >
              {/* Parallax Image Frame */}
              <div
                data-cursor="TRAIN"
                className={`h-[34vh] w-full shrink-0 overflow-hidden rounded-2xl border md:h-[78vh] md:w-[42vw] md:rounded-3xl ${
                  darkTheme
                    ? 'border-[rgba(244,241,234,0.16)] bg-[#141416]'
                    : 'border-[rgba(11,11,12,0.12)] bg-[#ECE8DF]'
                }`}
              >
                <img
                  src={property.image}
                  alt={property.title ?? `movement-img-${index + 1}`}
                  className={`industry-img h-full w-[125%] max-w-none object-cover opacity-0 industry-${property.imgClass} ${
                    darkTheme ? 'editorial-photo' : 'daylight-photo'
                  }`}
                  width={800}
                  height={1080}
                />
              </div>

              {/* Editorial Data Block */}
              <div className="flex w-full flex-col justify-center gap-3 md:w-[42vw] md:gap-6">
                <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4">
                  <p
                    className={`font-block font-mono-tabular text-[clamp(2.1rem,5.5vw,5.5rem)] leading-none opacity-0 industry-no industry-no-${property.no} ${
                      darkTheme ? 'text-[#C8B69E]' : 'text-[#C45B3B]'
                    }`}
                  >
                    {property.number}
                  </p>
                  {property.badge && (
                    <span
                      className={`font-mono-tabular rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] md:px-4 md:py-1.5 md:text-xs md:tracking-[0.16em] ${
                        darkTheme
                          ? 'border-[rgba(200,182,158,0.35)] bg-[#141416] text-[#C8B69E]'
                          : 'border-[rgba(11,11,12,0.16)] bg-white text-[#0B0B0C]'
                      }`}
                    >
                      {property.badge}
                    </span>
                  )}
                </div>

                {property.subtitle && (
                  <p
                    className={`text-label-bold text-[11px] md:text-[13px] ${
                      darkTheme ? 'text-[#9E998E]' : 'text-[#0B0B0C]/65'
                    }`}
                  >
                    {property.subtitle}
                  </p>
                )}

                <div className="flex flex-col gap-2.5 md:gap-5">
                  <h3
                    className={`font-block text-[clamp(1.6rem,3.6vw,3.6rem)] leading-[1.04] opacity-0 industry-title ${
                      darkTheme ? 'text-[#F4F1EA]' : 'text-[#0B0B0C]'
                    } ${property.titleClass}`}
                  >
                    {property.title}
                  </h3>

                  <div className="space-y-2 md:space-y-4">
                    {(property.paragraphs ?? []).map((para, pIndex) => (
                      <p
                        key={pIndex}
                        className={`text-sm font-medium leading-relaxed opacity-0 industry-content md:text-[clamp(1.0625rem,1.2vw,1.25rem)] md:leading-[1.6] ${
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
                      className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-[11px] font-extrabold uppercase tracking-[0.18em] md:px-7 md:py-3.5 md:text-xs md:tracking-[0.2em] ${
                        darkTheme
                          ? 'bg-[#F4F1EA] text-[#0B0B0C]'
                          : 'bg-[#0B0B0C] text-[#FAF8F4]'
                      }`}
                    >
                      <span>{property.ctaLabel ?? 'TRAIN IN STUDIO'}</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                    </WaterLink>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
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
