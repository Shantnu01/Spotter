import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDownRight, Play } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { HeroMotionCanvas } from '../HeroMotionCanvas'
import { MagneticButton } from '../MagneticButton'

gsap.registerPlugin(ScrollTrigger)

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 64,
        opacity: 0,
        duration: 1.15,
        stagger: 0.11,
        ease: 'power4.out',
        delay: 0.1,
      })

      if (frameRef.current && imageRef.current) {
        gsap.fromTo(
          frameRef.current,
          { clipPath: 'inset(6% 5% 6% 5% round 16px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          },
        )

        gsap.to(imageRef.current, {
          scale: 1.12,
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })
      }
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="bg-arch-grid-dark bg-studio-glow relative flex min-h-screen flex-col justify-between overflow-hidden pt-28 pb-10"
    >
      {/* Background Phive-style aperture image */}
      <div
        ref={frameRef}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <img
          ref={imageRef}
          src="/media/hero-gym.jpg"
          alt="SPOTTER dark architectural strength studio"
          className="editorial-photo h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0C]/85 via-[#0B0B0C]/50 to-[#0B0B0C]" />
      </div>

      {/* Live 60fps Kinetic Contour Backdrop */}
      <HeroMotionCanvas />

      {/* Subtle oversized watermark block lettering */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[1] -translate-y-1/2 select-none overflow-hidden text-center">
        <span className="font-block block text-[18vw] leading-none text-[#F4F1EA]/[0.025]">
          SPOTTER
        </span>
      </div>

      {/* Top metadata rail */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 md:px-12">
        <div className="hero-reveal text-label-bold flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(244,241,234,0.16)] pb-5 text-[#C8B69E]">
          <span>01 — ATHLETIC STRENGTH CLUB</span>
          <span className="hidden sm:inline text-[#F4F1EA]/80">REAL-TIME FORM INTELLIGENCE</span>
          <span className="font-mono-tabular text-[#C8B69E]">7 CORE LIFTS</span>
        </div>
      </div>

      {/* Main heavyweight block typographic centerpiece */}
      <div className="relative z-10 mx-auto my-auto w-full max-w-[1440px] px-6 py-16 md:px-12">
        <div className="max-w-6xl">
          <p className="hero-reveal text-label-bold mb-5 text-[#C8B69E]">
            HEAVY IRON · VERIFIED DEPTH · ZERO EGO
          </p>
          <h1
            data-cursor-text=""
            className="hero-reveal font-block text-[clamp(3.4rem,8.8vw,8.2rem)] leading-[0.88] text-[#F4F1EA]"
          >
            OWN EVERY{' '}
            <span className="text-[#C8B69E]">SINGLE</span>
            <br />
            REP.
          </h1>
          <p
            data-cursor-text=""
            className="hero-reveal font-body-lg mt-8 max-w-2xl text-[#F4F1EA]/85"
          >
            Built for athletes who refuse half-reps. SPOTTER pairs dark architectural
            training with live form intelligence—locking in depth, tempo, and power
            from first warm-up to max effort.
          </p>

          <div className="hero-reveal mt-10 flex flex-wrap items-center gap-6">
            <div data-magnetic="" className="inline-block rounded-full">
              <MagneticButton
                waterColor="#C8B69E"
                onClick={() => navigate('/studio')}
                className="inline-flex items-center gap-3 rounded-full bg-[#F4F1EA] px-9 py-4.5 text-sm font-extrabold uppercase tracking-[0.18em] text-[#0B0B0C]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>ENTER AI STUDIO</span>
              </MagneticButton>
            </div>

            <a
              data-magnetic=""
              href="#movements"
              className="inline-flex items-center gap-2 border-b-2 border-[rgba(244,241,234,0.35)] pb-1.5 text-sm font-bold uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors hover:border-[#C8B69E] hover:text-[#C8B69E]"
            >
              <span>EXPLORE 7 MOVEMENTS</span>
              <ArrowDownRight className="h-4 w-4" strokeWidth={2} />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Swiss-grid telemetry footer */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 md:px-12">
        <div className="hero-reveal grid grid-cols-2 gap-6 border-t border-[rgba(244,241,234,0.16)] pt-6 md:grid-cols-4">
          <div>
            <p className="text-label-bold text-[#9E998E]">
              STANDARD
            </p>
            <p className="font-grotesk-bold mt-1.5 text-base uppercase text-[#F4F1EA] md:text-lg">
              FULL DEPTH ONLY
            </p>
          </div>
          <div>
            <p className="text-label-bold text-[#9E998E]">
              PRECISION
            </p>
            <p className="font-grotesk-bold mt-1.5 text-base uppercase text-[#F4F1EA] md:text-lg">
              LIVE JOINT TRACKING
            </p>
          </div>
          <div>
            <p className="text-label-bold text-[#9E998E]">
              DISCIPLINE
            </p>
            <p className="font-grotesk-bold mt-1.5 text-base uppercase text-[#F4F1EA] md:text-lg">
              SYMMETRY & TEMPO
            </p>
          </div>
          <div className="text-right">
            <p className="text-label-bold text-[#9E998E]">
              SCROLL
            </p>
            <p className="font-mono-tabular mt-1.5 text-base font-bold text-[#C8B69E] md:text-lg">
              ↓ EXPLORE
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
