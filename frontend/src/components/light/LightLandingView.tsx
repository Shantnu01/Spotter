import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDownRight, ArrowUpRight, Play } from 'lucide-react'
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

const APP_FEATURES = [
  {
    code: '01',
    title: 'LIVE WEBRTC POSE TRACKING',
    detail: 'Streams webcam frames to MediaPipe on the backend for real-time skeleton overlay and full-ROM rep verification.',
  },
  {
    code: '02',
    title: '13 CALIBRATED DETECTORS',
    detail: 'Squats, reverse lunges, RDLs, glute bridges, calf raises, push-ups, rows, presses, curls, extensions, pull-ups, and jumps.',
  },
  {
    code: '03',
    title: 'REAL-TIME VOICE COACH',
    detail: 'Groq + LangGraph + gTTS audio cues stream directly over WebSocket to fix form mid-set without looking away.',
  },
  {
    code: '04',
    title: 'PROFILE & RECOMMENDATIONS',
    detail: 'Set your goals, equipment, and injuries once to unlock filtered eligible exercises and daily recommendations.',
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
      <section
        id="how-it-works"
        className="bg-normal-paper relative border-t border-[rgba(11,11,12,0.12)] py-24 md:py-32"
      >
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

      {/* 5. Live App Showcase & Platform Features */}
      <section
        id="features"
        className="bg-cardstock-paper relative border-t border-[rgba(11,11,12,0.12)] pt-24 pb-20"
      >
        <PaintSplashes zone="footer" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-label-bold text-[#C45B3B]">
                05 — INSIDE SPOTTER
              </p>
              <h2 className="font-block mt-3 text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.94] text-[#0B0B0C]">
                BUILT FOR REAL REPS.
              </h2>
            </div>
            <p className="font-body-lg max-w-md text-[#0B0B0C]/75">
              A live preview of the AI Studio—<TextHighlighter tone="amber">zero guesswork</TextHighlighter>, real-time camera verification on every set.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            {/* Left: Live App Preview Frame */}
            <div className="flex flex-col overflow-hidden rounded-3xl border border-[rgba(11,11,12,0.16)] bg-[#0B0B0C] p-3 shadow-[0_18px_45px_rgba(11,11,12,0.14)] lg:col-span-7">
              <div className="flex items-center justify-between px-3 pt-1 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C45B3B]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D99B52]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7FA68A]" />
                  <span className="ml-2 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#EEF1DA]/75">
                    SPOTTER · AI STUDIO PREVIEW
                  </span>
                </div>
                <span className="rounded-full bg-[#7FA68A]/20 px-3 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] text-[#7FA68A]">
                  WEBRTC LIVE
                </span>
              </div>
              <div className="relative flex-1 overflow-hidden rounded-2xl">
                <img
                  src="/media/spotter-session.jpg"
                  alt="SPOTTER AI Studio live pose tracking interface"
                  className="h-full min-h-[280px] w-full object-cover opacity-85"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/90 via-transparent to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-4">
                  <div className="rounded-2xl border border-[rgba(244,241,234,0.16)] bg-[#0B0B0C]/85 px-4 py-3 backdrop-blur-md">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#C8B69E]">
                      AI COACH CUE
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#EEF1DA]">
                      “Keep your chest proud—full depth verified.”
                    </p>
                  </div>
                  <div className="flex gap-2.5">
                    <div className="rounded-2xl border border-[rgba(244,241,234,0.16)] bg-[#0B0B0C]/85 px-4 py-2.5 text-center backdrop-blur-md">
                      <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#EEF1DA]/60">
                        SET
                      </span>
                      <span className="font-mono-tabular text-xl font-bold text-[#EEF1DA]">
                        2/3
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[rgba(244,241,234,0.16)] bg-[#0B0B0C]/85 px-4 py-2.5 text-center backdrop-blur-md">
                      <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#EEF1DA]/60">
                        REPS
                      </span>
                      <span className="font-mono-tabular text-xl font-bold text-[#7FA68A]">
                        18
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Real Backend Feature List + CTAs */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-5">
              <div className="grid grid-cols-1 gap-4">
                {APP_FEATURES.map((feat) => (
                  <div
                    key={feat.code}
                    className="rounded-2xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-xs font-bold text-[#C45B3B]">
                        {feat.code}
                      </span>
                      <h3 className="font-block text-lg text-[#0B0B0C]">
                        {feat.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#0B0B0C]/75">
                      {feat.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <WaterLink
                  to="/studio"
                  waterColor="#C45B3B"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#EEF1DA]"
                >
                  <span>ENTER STUDIO</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </WaterLink>
                <WaterLink
                  to="/exercises"
                  waterColor="#0B0B0C"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[rgba(11,11,12,0.22)] bg-[#F6F8EB] px-6 py-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#0B0B0C] hover:text-[#EEF1DA]"
                >
                  <span>13 EXERCISES</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </WaterLink>
              </div>
            </div>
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
