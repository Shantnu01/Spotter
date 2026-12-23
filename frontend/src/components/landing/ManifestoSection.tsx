import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)

const MANIFESTO_LINES = [
  'ANY GYM CAN COUNT WEIGHT.',
  'SPOTTER GUARDS YOUR FORM—',
  'LOCKING IN FULL DEPTH, TEMPO,',
  'AND POWER WHEN FATIGUE HITS.',
]

const CODE_PILLARS = [
  {
    index: '01',
    title: 'VERIFIED DEPTH',
    metric: '≤ 92° FLEXION',
    description:
      'Every squat, lunge, and press is measured against strict anatomical range-of-motion thresholds—no partial reps counted.',
  },
  {
    index: '02',
    title: 'CONTROLLED TEMPO',
    metric: 'ECCENTRIC LOCK',
    description:
      'Eliminates momentum and ego-lifting by tracking descent speed and full dead-hang or overhead lockout pauses.',
  },
  {
    index: '03',
    title: 'BILATERAL SYMMETRY',
    metric: '≥ 95% BALANCE',
    description:
      'Detects left-right hip shift and shoulder drift in real time so your final heavy set stays as clean as your first.',
  },
]

export function ManifestoSection() {
  const containerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.manifesto-word',
        { opacity: 0.16, y: 14 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top 72%',
            end: 'center 50%',
            scrub: true,
          },
        },
      )

      gsap.utils.toArray<HTMLElement>('.code-pillar-rule').forEach((rule) => {
        gsap.fromTo(
          rule,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.85,
            ease: 'power3.out',
            transformOrigin: 'left center',
            scrollTrigger: {
              trigger: rule,
              start: 'top 88%',
              once: true,
            },
          },
        )
      })

      gsap.fromTo(
        '.code-pillar-card',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.code-pillars-grid',
            start: 'top 86%',
            once: true,
          },
        },
      )
    }, containerRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={containerRef}
      className="bg-arch-grid-dark bg-studio-glow relative overflow-hidden border-t border-[rgba(244,241,234,0.12)] bg-[#0D0D0F] py-20 text-[#F4F1EA] md:py-40"
    >
      {/* Subtle watermark block lettering */}
      <div className="pointer-events-none absolute -right-10 top-12 select-none">
        <span className="font-block text-[14vw] leading-none text-[#F4F1EA]/[0.03]">
          CODE
        </span>
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="text-label-bold text-[#C8B69E]">
              02 — THE CODE
            </p>
            <p className="font-body-lg mt-4 max-w-[300px] text-[#F4F1EA]/75">
              NO HALF REPS. NO EGO LIFTING. EVERY MOVEMENT EARNED CLEANLY.
            </p>
          </div>

          <div className="md:col-span-8">
            <h2 className="font-block text-[clamp(1.65rem,4.3vw,4rem)] leading-[1.04] text-[#F4F1EA]">
              {MANIFESTO_LINES.map((line, lineIdx) => (
                <span key={lineIdx} className="block">
                  {line.split(' ').map((word, wordIdx) => (
                    <span
                      key={`${lineIdx}-${wordIdx}`}
                      className="manifesto-word mr-[0.24em] inline-block"
                    >
                      {word}
                    </span>
                  ))}
                </span>
              ))}
            </h2>
          </div>
        </div>

        {/* 3-Column Dark Architectural Code Pillars */}
        <div className="code-pillars-grid mt-24 grid grid-cols-1 gap-10 md:grid-cols-3">
          {CODE_PILLARS.map((pillar) => (
            <div key={pillar.index} className="code-pillar-card">
              <div className="code-pillar-rule mb-6 h-[1px] w-full bg-[#C8B69E]/45" />
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-sm font-bold text-[#C8B69E]">
                  {pillar.index}
                </span>
                <span className="font-mono-tabular rounded-full border border-[rgba(200,182,158,0.3)] bg-[#141416] px-3 py-1 text-xs font-bold text-[#7FA68A]">
                  {pillar.metric}
                </span>
              </div>
              <h3 className="font-block mt-5 text-2xl text-[#F4F1EA]">
                {pillar.title}
              </h3>
              <p className="font-body-lg mt-3 text-[#F4F1EA]/70">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
