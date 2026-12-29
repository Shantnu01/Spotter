import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDownRight, ArrowUpRight, Check, Play } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { MOVEMENTS } from '../../data/movements'
import { HeroMotionCanvas } from '../HeroMotionCanvas'
import { MagneticButton } from '../MagneticButton'
import { WaterLink } from '../WaterButton'
import { AlternatingColumnsSection } from './AlternatingColumnsSection'
import { ExperimentalDoorReveal } from './ExperimentalSectionTransition'
import { PaintSplashes } from './PaintSplashes'
import { TextHighlighter } from './TextHighlighter'

// Experimental 4cs-ad.co.jp inspired section-change transitions (set false to disable)
const EXPERIMENTAL_SECTION_TRANSITIONS = true
import HorizontalFeatureReveal, {
  type FeatureRevealProperty,
} from '../ui/horizontal-feature-reveal'
import TokyoSkylineHero from '../ui/sunset-skyline-hero'

// Toggle to false to roll back to the Split Poster Hero
const USE_EXPERIMENTAL_VIDEO_HERO = true

gsap.registerPlugin(ScrollTrigger)

const LIGHT_TIERS = [
  {
    code: '01',
    name: 'OPEN STUDIO',
    price: '$0',
    cadence: 'SANDBOX',
    description:
      'Immediate browser access to all 7 strength detectors, rep counting, and local session logs.',
    features: [
      'All 7 foundational strength lifts',
      'Live form & depth telemetry',
      'Daily per-exercise volume log',
    ],
    cta: 'ENTER STUDIO',
    to: '/studio',
    featured: false,
  },
  {
    code: '02',
    name: 'ATELIER MEMBER',
    price: '$48',
    cadence: 'MONTHLY',
    description:
      'Persistent training archive, bilateral symmetry diagnostics, and structured set programming.',
    features: [
      'Persistent cloud workout history',
      'Joint-angle & tempo symmetry',
      'Custom set & rep targets',
    ],
    cta: 'START SESSION',
    to: '/studio',
    featured: true,
  },
  {
    code: '03',
    name: 'PRIVATE CLUB',
    price: '$140',
    cadence: 'MONTHLY',
    description:
      'Dedicated coach review, custom depth thresholds, and full architectural floor access.',
    features: [
      '1-on-1 form & bar-path audits',
      'Custom depth threshold tuning',
      'Full raw telemetry export',
    ],
    cta: 'TRAINING LOG',
    to: '/history',
    featured: false,
  },
]

export function LightLandingView() {
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.light-hero-in', {
        y: 38,
        opacity: 0,
        duration: 0.9,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })

      // Hero stage expansion on scroll
      gsap.fromTo(
        '.light-hero-stage',
        { scale: 0.93, borderRadius: '32px' },
        {
          scale: 1,
          borderRadius: '16px',
          ease: 'none',
          scrollTrigger: {
            trigger: '.light-hero-stage',
            start: 'top 85%',
            end: 'top 20%',
            scrub: true,
          },
        },
      )

      gsap.to('.light-hero-photo', {
        scale: 1.08,
        yPercent: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: '.light-hero-stage',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      })

      // Full-screen movement chapters: clip-path reveal + inner image parallax
      gsap.utils.toArray<HTMLElement>('.light-chapter-section').forEach((sec) => {
        const media = sec.querySelector<HTMLElement>('.light-chapter-media')
        const img = sec.querySelector<HTMLElement>('.light-chapter-img')
        const copy = sec.querySelector<HTMLElement>('.light-chapter-copy')

        if (media) {
          gsap.fromTo(
            media,
            { clipPath: 'inset(12% 0% 12% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'power2.out',
              scrollTrigger: {
                trigger: sec,
                start: 'top 85%',
                end: 'top 20%',
                scrub: true,
              },
            },
          )
        }

        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.12, yPercent: -5 },
            {
              scale: 1,
              yPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: sec,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }

        if (copy) {
          gsap.fromTo(
            copy,
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: sec,
                start: 'top 72%',
                once: true,
              },
            },
          )
        }
      })

      // Section 03 diptych aperture reveal
      gsap.utils.toArray<HTMLElement>('.light-diptych-frame').forEach((frame) => {
        gsap.fromTo(
          frame,
          { clipPath: 'inset(8% 0% 8% 0% round 24px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 24px)',
            ease: 'power2.out',
            scrollTrigger: {
              trigger: frame,
              start: 'top 86%',
              end: 'top 40%',
              scrub: true,
            },
          },
        )
      })

      // Membership tier stagger + footer wordmark rise
      gsap.fromTo(
        '.light-tier-card',
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.light-tiers-grid',
            start: 'top 88%',
            once: true,
          },
        },
      )

      gsap.fromTo(
        '.light-footer-rise',
        { yPercent: 35, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.light-footer-wrap',
            start: 'top 92%',
            once: true,
          },
        },
      )

      requestAnimationFrame(() => ScrollTrigger.refresh())
    }, rootRef)

    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={rootRef}
      className="bg-arch-grid-light bg-[#EEF1DA] text-[#0B0B0C]"
    >
      {/* 1. Experimental Auto-Play Sunset Video Hero (toggle USE_EXPERIMENTAL_VIDEO_HERO=false to roll back) */}
      {USE_EXPERIMENTAL_VIDEO_HERO ? (
        <TokyoSkylineHero
          videoSrc="/media/sunset-runner.mp4"
          posterSrc="/media/hero-gym.jpg"
          title="PRECISION BUILT FOR STRENGTH."
          brandMark="SPOTTER"
          scrollHint="SCROLL TO REVEAL"
          hideNav
          autoPlayLoop
          lightTheme
          scrubDistance={1000}
        />
      ) : (
        <section className="light-hero-section relative overflow-hidden pt-28 pb-14 md:pt-32 md:pb-16">
        <HeroMotionCanvas />

        <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            {/* Left 8 Columns: Oversized Left-Aligned Headline + Copy */}
            <div className="lg:col-span-8">
              <div className="light-hero-in inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.22em] text-[#0B0B0C]/70">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C45B3B]" />
                <span>01 — ATHLETIC FORM LAB · 7 CALIBRATED LIFTS</span>
              </div>

              <h1
                data-cursor-text=""
                className="light-hero-in font-block mt-6 text-[clamp(2.8rem,6.4vw,6rem)] leading-[0.88] text-[#0B0B0C]"
              >
                PRECISION BUILT
                <br />
                FOR <span className="text-[#C45B3B]">STRENGTH.</span>
              </h1>

              <div className="light-hero-in mt-7 flex flex-wrap items-center gap-6">
                <p
                  data-cursor-text=""
                  className="font-body-lg max-w-xl text-[#0B0B0C]/75"
                >
                  Clean architectural training without visual noise. SPOTTER
                  tracks every squat, press, and pull in real time.
                </p>

                <a
                  data-magnetic=""
                  href="#movements"
                  className="btn-water group inline-flex items-center gap-2 rounded-full border border-[rgba(11,11,12,0.25)] bg-[#F6F8EB] px-7 py-4 text-sm font-bold uppercase tracking-[0.18em] text-[#0B0B0C] transition-colors hover:text-[#EEF1DA]"
                >
                  <span
                    className="btn-water-fill"
                    style={{ backgroundColor: '#0B0B0C' }}
                  >
                    <svg
                      className="btn-water-wave"
                      viewBox="0 0 200 20"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M0,10 Q25,0 50,10 T100,10 T150,10 T200,10 L200,20 L0,20 Z"
                        fill="#0B0B0C"
                      />
                    </svg>
                  </span>
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <span>EXPLORE LIFTS</span>
                    <ArrowDownRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </a>
              </div>
            </div>

            {/* Right 4 Columns: Floating Circular Water-Fill 'ENTER STUDIO' Badge */}
            <div className="light-hero-in flex flex-col items-start gap-5 lg:col-span-4 lg:items-end">
              <div data-magnetic="" className="inline-block rounded-full">
                <MagneticButton
                  waterColor="#C45B3B"
                  onClick={() => navigate('/studio')}
                  className="flex h-40 w-40 flex-col items-center justify-center rounded-full bg-[#0B0B0C] text-center text-xs font-extrabold uppercase tracking-[0.2em] text-[#EEF1DA] shadow-lg md:h-44 md:w-44"
                >
                  <div className="flex flex-col items-center gap-2.5">
                    <Play className="h-5 w-5 fill-current" />
                    <span className="leading-tight">
                      ENTER
                      <br />
                      STUDIO
                    </span>
                  </div>
                </MagneticButton>
              </div>
              <div className="text-left lg:text-right">
                <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                  98% SYMMETRY · SUB-30MS
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
                  REAL-TIME POSE TELEMETRY
                </p>
              </div>
            </div>
          </div>

          {/* Bottom-Docked Full-Width Daylight Motion Strip */}
          <div
            data-cursor="STUDIO"
            onClick={() => navigate('/studio')}
            className="light-hero-stage relative mt-10 h-[34vh] min-h-[240px] w-full cursor-pointer overflow-hidden border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-2 shadow-sm md:h-[38vh]"
          >
            <div className="relative h-full w-full overflow-hidden rounded-[22px]">
              <img
                src="/media/hero-gym.jpg"
                alt="SPOTTER architectural training floor"
                className="light-hero-photo daylight-photo h-full w-full object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgba(11,11,12,0.1)] bg-[#F6F8EB]/95 px-6 py-3.5 backdrop-blur-md">
                <span className="text-label-bold text-[#C45B3B]">
                  LIVE BIOMECHANICS · FULL DEPTH STANDARD
                </span>
                <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-[#0B0B0C]">
                  SCROLL TO EXPLORE 01–07 ↓
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 2. Horizontal Feature Reveal (01–07 Movements, preserving exact images, content & Warm Ivory palette) */}
      <div id="movements" className="border-t border-[rgba(11,11,12,0.12)]">
        <HorizontalFeatureReveal
          bgColor="#EEF1DA"
          imageParallaxRange={22}
          cardGap={12}
          properties={MOVEMENTS.map<FeatureRevealProperty>((item, idx) => ({
            number: item.index,
            no: idx + 1,
            imgClass: `img-${idx + 1}`,
            titleClass: `property-title-${idx + 1}`,
            contentClass: `property-content-${idx + 1}`,
            title: item.name,
            subtitle: item.discipline,
            badge: item.targetAngle,
            image: item.image,
            ctaTo: `/studio?exercise=${encodeURIComponent(item.name)}`,
            ctaLabel: 'TRAIN IN STUDIO',
            paragraphs: [item.tagline, item.biomechanics],
          }))}
        />
      </div>

      {/* 3. Daylight Philosophy & Diptych (Normal Smooth Cotton Paper) */}
      <section className="bg-normal-paper relative border-t border-[rgba(11,11,12,0.12)] py-24 md:py-32">
        <PaintSplashes zone="studio" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-label-bold text-[#C45B3B]">
                03 — STUDIO STANDARD
              </p>
              <h2 className="font-block mt-4 text-[clamp(1.85rem,2.8vw,2.65rem)] leading-[0.98] text-[#0B0B0C]">
                FORM IS
                <br />
                NON-NEGOTIABLE.
              </h2>
              <p className="font-body-lg mt-6 text-[#0B0B0C]/75">
                A spotter doesn’t lift the bar for you—a spotter{' '}
                <TextHighlighter tone="amber">guards your technique</TextHighlighter>{' '}
                when fatigue arrives. Every set is logged cleanly to your daily
                volume archive.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
              <div className="light-diptych-frame aspect-[4/3] overflow-hidden rounded-3xl border border-[rgba(11,11,12,0.12)] bg-[#F6F8EB] p-2">
                <img
                  src="/media/studio-interior.jpg"
                  alt="Training floor"
                  className="daylight-photo h-full w-full rounded-2xl object-cover"
                />
              </div>
              <div className="light-diptych-frame aspect-[4/3] overflow-hidden rounded-3xl border border-[rgba(11,11,12,0.12)] bg-[#F6F8EB] p-2">
                <img
                  src="/media/spotter-session.jpg"
                  alt="Barbell session"
                  className="daylight-photo h-full w-full rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 4cs-ad Inspired Alternating L->R / R->L Telemetry Columns */}
      {EXPERIMENTAL_SECTION_TRANSITIONS ? (
        <ExperimentalDoorReveal label="04 — VERIFIED TELEMETRY">
          <AlternatingColumnsSection />
        </ExperimentalDoorReveal>
      ) : (
        <AlternatingColumnsSection />
      )}

      {/* 5. Clean Membership Grid (Pressed Cardstock Paper — Second-Last Section) */}
      <section className="bg-cardstock-paper relative border-t border-[rgba(11,11,12,0.12)] pt-24 pb-20">
        <PaintSplashes zone="footer" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-label-bold text-[#C45B3B]">05 — ACCESS</p>
              <h2 className="font-block mt-3 text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.94] text-[#0B0B0C]">
                BUILT FOR DISCIPLINE.
              </h2>
            </div>
            <p className="font-body-lg max-w-md text-[#0B0B0C]/75">
              Start immediately in the AI Studio—<TextHighlighter tone="amber">zero friction</TextHighlighter>, pure movement
              precision.
            </p>
          </div>

          <div className="light-tiers-grid grid grid-cols-1 gap-6 lg:grid-cols-3">
            {LIGHT_TIERS.map((tier) => (
              <div
                key={tier.code}
                className={`light-tier-card flex flex-col justify-between rounded-3xl border p-8 md:p-10 ${
                  tier.featured
                    ? 'border-[#0B0B0C] bg-[#0B0B0C] text-[#EEF1DA]'
                    : 'border-[rgba(11,11,12,0.14)] bg-crumpled-paper text-[#0B0B0C]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono-tabular text-sm font-bold ${
                        tier.featured ? 'text-[#C8B69E]' : 'text-[#C45B3B]'
                      }`}
                    >
                      TIER {tier.code}
                    </span>
                    {tier.featured && (
                      <span className="rounded-full bg-[#C45B3B] px-3.5 py-1 text-xs font-bold uppercase tracking-[0.14em] text-white">
                        POPULAR
                      </span>
                    )}
                  </div>

                  <h3 className="font-block mt-6 text-3xl">{tier.name}</h3>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-mono-tabular text-4xl font-bold">
                      {tier.price}
                    </span>
                    <span
                      className={`text-xs font-bold uppercase tracking-[0.16em] ${
                        tier.featured ? 'text-[#EEF1DA]/70' : 'text-[#0B0B0C]/60'
                      }`}
                    >
                      / {tier.cadence}
                    </span>
                  </div>

                  <p
                    className={`font-body-lg mt-5 ${
                      tier.featured ? 'text-[#EEF1DA]/80' : 'text-[#0B0B0C]/75'
                    }`}
                  >
                    {tier.description}
                  </p>

                  <ul className="mt-8 space-y-3.5 border-t border-current/15 pt-6">
                    {tier.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-3 text-base font-medium"
                      >
                        <Check
                          className={`mt-1 h-4 w-4 shrink-0 ${
                            tier.featured ? 'text-[#C8B69E]' : 'text-[#C45B3B]'
                          }`}
                          strokeWidth={2.5}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <WaterLink
                  to={tier.to}
                  waterColor={tier.featured ? '#C8B69E' : '#C45B3B'}
                  className={`mt-10 inline-flex items-center justify-between rounded-full px-6 py-4 text-xs font-extrabold uppercase tracking-[0.2em] transition-colors ${
                    tier.featured
                      ? 'bg-[#EEF1DA] text-[#0B0B0C]'
                      : 'bg-[#0B0B0C] text-[#EEF1DA]'
                  }`}
                >
                  <span>{tier.cta}</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </WaterLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Light Footer */}
      <footer className="bg-crumpled-paper relative border-t border-[rgba(11,11,12,0.14)] py-12">
        <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
          <div className="light-footer-wrap overflow-hidden">
            <div className="light-footer-rise flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <p className="font-block inline-block origin-bottom-left pl-0.5 text-[clamp(2.2rem,8.5vw,7.5rem)] leading-[0.82] text-[#0B0B0C] sm:scale-x-[1.45] sm:scale-y-[0.78]">
                SPOTTER
              </p>
              <div className="flex shrink-0 flex-col gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#0B0B0C]/65 sm:text-right">
                <span>ATHLETIC STRENGTH & FORM CLUB</span>
                <span className="font-mono-tabular text-[#C45B3B]">
                  © 2026 SPOTTER STUDIO
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
