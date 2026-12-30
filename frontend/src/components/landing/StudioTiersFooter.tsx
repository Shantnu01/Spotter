import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUpRight, Check } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { WaterLink } from '../WaterButton'

gsap.registerPlugin(ScrollTrigger)

const TIERS = [
  {
    code: 'TIER 01',
    name: 'OPEN STUDIO',
    price: '$0',
    cadence: 'SANDBOX ACCESS',
    description:
      'Immediate access to all 7 calibrated strength detectors, live rep tracking, and local session logs.',
    features: [
      'All 7 foundational strength movements',
      'Real-time form & depth HUD',
      'Daily per-exercise volume log',
    ],
    cta: 'ENTER STUDIO',
    to: '/studio',
    highlighted: false,
  },
  {
    code: 'TIER 02',
    name: 'ATELIER MEMBER',
    price: '$48',
    cadence: 'PER MONTH',
    description:
      'Persistent cloud training history, bilateral symmetry diagnostics, and structured periodization.',
    features: [
      'Persistent daily workout archive',
      'Joint-angle & tempo symmetry metrics',
      'Custom set & rep target programming',
    ],
    cta: 'START SESSION',
    to: '/studio',
    highlighted: true,
  },
  {
    code: 'TIER 03',
    name: 'PRIVATE CLUB',
    price: '$140',
    cadence: 'PER MONTH',
    description:
      'Dedicated biomechanics coach review, custom depth thresholds, and full architectural floor access.',
    features: [
      '1-on-1 form & bar-path audits',
      'Custom angle & depth threshold tuning',
      'Full raw telemetry export',
    ],
    cta: 'VIEW TRAINING LOG',
    to: '/history',
    highlighted: false,
  },
]

export function StudioTiersFooter() {
  const footerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.dark-tier-card',
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.dark-tiers-grid',
            start: 'top 86%',
            once: true,
          },
        },
      )

      gsap.fromTo(
        '.footer-wordmark-rise',
        { yPercent: 40, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.footer-wordmark-wrap',
            start: 'top 92%',
            once: true,
          },
        },
      )
    }, footerRef)

    return () => ctx.revert()
  }, [])

  return (
    <footer
      ref={footerRef}
      className="bg-arch-grid-dark bg-studio-glow relative border-t border-[rgba(244,241,234,0.12)] bg-[#0B0B0C] pt-24 pb-12"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-label-bold text-[#C8B69E]">
              05 — MEMBERSHIP
            </p>
            <h2 className="font-block mt-3 text-[clamp(2.3rem,4.6vw,4.1rem)] leading-[0.94] text-[#F4F1EA]">
              BUILT FOR{' '}
              <span className="text-[#C8B69E]">DISCIPLINE.</span>
            </h2>
          </div>
          <p className="font-body-lg max-w-md text-[#F4F1EA]/75">
            Step directly into the AI Studio—zero friction, zero clutter, pure
            training feedback.
          </p>
        </div>

        {/* Swiss Grid Membership Tiers */}
        <div className="dark-tiers-grid grid grid-cols-1 divide-y divide-[rgba(244,241,234,0.14)] border border-[rgba(244,241,234,0.14)] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {TIERS.map((tier) => (
            <div
              key={tier.code}
              className={`dark-tier-card flex flex-col justify-between p-8 md:p-10 ${
                tier.highlighted ? 'bg-[#141416]' : 'bg-[#0B0B0C]/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C8B69E]">
                    {tier.code}
                  </span>
                  {tier.highlighted && (
                    <span className="rounded-full border border-[#C8B69E]/50 px-3 py-0.5 text-xs font-bold uppercase tracking-[0.16em] text-[#C8B69E]">
                      RECOMMENDED
                    </span>
                  )}
                </div>

                <h3 className="font-block mt-6 text-2xl text-[#F4F1EA] md:text-3xl">
                  {tier.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono-tabular text-4xl font-bold text-[#F4F1EA]">
                    {tier.price}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#9E998E]">
                    / {tier.cadence}
                  </span>
                </div>

                <p className="font-body-lg mt-5 text-[#F4F1EA]/75">
                  {tier.description}
                </p>

                <ul className="mt-8 space-y-3.5 border-t border-[rgba(244,241,234,0.12)] pt-6">
                  {tier.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-3 text-base font-medium text-[#F4F1EA]/90"
                    >
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-[#C8B69E]"
                        strokeWidth={2}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <WaterLink
                to={tier.to}
                waterColor="#C8B69E"
                className={`mt-10 inline-flex items-center justify-between rounded-full px-6 py-4 text-xs font-extrabold uppercase tracking-[0.2em] transition-colors duration-300 ${
                  tier.highlighted
                    ? 'bg-[#F4F1EA] text-[#0B0B0C]'
                    : 'border border-[rgba(244,241,234,0.24)] text-[#F4F1EA] hover:text-[#0B0B0C]'
                }`}
              >
                <span>{tier.cta}</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </WaterLink>
            </div>
          ))}
        </div>

        {/* Oversized architectural block wordmark */}
        <div className="footer-wordmark-wrap mt-24 overflow-hidden border-t border-[rgba(244,241,234,0.14)] pt-12">
          <div className="footer-wordmark-rise flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <p className="font-block inline-block origin-bottom-left pl-0.5 text-[clamp(2.2rem,8.5vw,7.5rem)] leading-[0.82] text-[#F4F1EA]/95 sm:scale-x-[1.45] sm:scale-y-[0.78]">
              SPOTTER
            </p>
            <div className="flex shrink-0 flex-col gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#9E998E] sm:text-right">
              <span>ATHLETIC STRENGTH & FORM CLUB</span>
              <span className="font-mono-tabular text-[#C8B69E]">
                © 2026 SPOTTER STUDIO
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
