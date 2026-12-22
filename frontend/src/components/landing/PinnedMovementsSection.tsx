import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MOVEMENTS } from '../../data/movements'

gsap.registerPlugin(ScrollTrigger)

export function PinnedMovementsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>('.movement-step-trigger')
      panels.forEach((panel, idx) => {
        ScrollTrigger.create({
          trigger: panel,
          start: 'top 52%',
          end: 'bottom 52%',
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        })

        const rule = panel.querySelector('.movement-rule')
        if (rule) {
          gsap.fromTo(
            rule,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.75,
              ease: 'power3.out',
              transformOrigin: 'left center',
              scrollTrigger: {
                trigger: panel,
                start: 'top 86%',
                once: true,
              },
            },
          )
        }

        gsap.fromTo(
          panel,
          { y: 24, opacity: 0.25 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: panel,
              start: 'top 86%',
              once: true,
            },
          },
        )
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  const active = MOVEMENTS[activeIndex] ?? MOVEMENTS[0]
  const progressPct = ((activeIndex + 1) / MOVEMENTS.length) * 100

  return (
    <section
      id="movements"
      ref={sectionRef}
      className="bg-arch-grid-dark bg-studio-glow relative border-t border-[rgba(244,241,234,0.12)] bg-[#0B0B0C]"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-12 md:py-32">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6 border-b border-[rgba(244,241,234,0.16)] pb-8">
          <div>
            <p className="text-label-bold text-[#C8B69E]">
              03 — MOVEMENT LIBRARY
            </p>
            <h2 className="font-block mt-3 text-[clamp(1.7rem,4.8vw,4.5rem)] leading-[0.94] text-[#F4F1EA]">
              SEVEN CALIBRATED{' '}
              <span className="text-[#C8B69E]">DISCIPLINES.</span>
            </h2>
          </div>
          <p className="font-body-lg max-w-md text-[#F4F1EA]/75">
            Built around foundational strength patterns. Every rep is verified
            against real range-of-motion standards.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Sticky Editorial Frame with Phive-style clip-path wipe + progress rail */}
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-28">
              <div
                data-cursor="VIEW"
                className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.14)] bg-[#141416] sm:aspect-[4/5]"
              >
                {MOVEMENTS.map((item, idx) => (
                  <img
                    key={item.id}
                    src={item.image}
                    alt={item.name}
                    style={{
                      objectPosition: item.focalPoint,
                      clipPath:
                        idx === activeIndex
                          ? 'inset(0% 0% 0% 0%)'
                          : idx < activeIndex
                            ? 'inset(0% 0% 100% 0%)'
                            : 'inset(100% 0% 0% 0%)',
                    }}
                    className={`editorial-photo absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out ${
                      idx === activeIndex ? 'scale-100 opacity-100' : 'scale-108 opacity-0'
                    }`}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-transparent to-transparent opacity-90" />

                {/* Vertical index progress rail */}
                <div className="absolute top-6 right-6 bottom-32 w-[2px] overflow-hidden rounded-full bg-[rgba(244,241,234,0.14)]">
                  <div
                    className="w-full bg-[#C8B69E] transition-all duration-500 ease-out"
                    style={{ height: `${progressPct}%` }}
                  />
                </div>

                {/* Bold Block Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-7 md:p-9">
                  <div className="flex items-center justify-between border-b border-[rgba(244,241,234,0.18)] pb-4">
                    <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C8B69E]">
                      {active.index} / 07
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-[#7FA68A]">
                      {active.targetAngle}
                    </span>
                  </div>
                  <h3 className="font-block mt-4 text-3xl text-[#F4F1EA] md:text-4xl">
                    {active.name}
                  </h3>
                  <p className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C8B69E]">
                    {active.landmarks}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Scrollable Info Blocks */}
          <div className="flex flex-col lg:col-span-6">
            {MOVEMENTS.map((item, idx) => {
              const isActive = idx === activeIndex
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className="movement-step-trigger group py-10 transition-colors duration-300 first:pt-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-mono-tabular text-sm font-bold transition-colors ${
                          isActive ? 'text-[#C8B69E]' : 'text-[#9E998E]'
                        }`}
                      >
                        {item.index}
                      </span>
                      <h4
                        className={`font-block text-2xl transition-colors md:text-3xl ${
                          isActive ? 'text-[#F4F1EA]' : 'text-[#F4F1EA]/55'
                        }`}
                      >
                        {item.name}
                      </h4>
                    </div>
                    <span className="rounded-full border border-[rgba(200,182,158,0.3)] px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#C8B69E]">
                      {item.discipline}
                    </span>
                  </div>

                  <p className="font-grotesk-bold mt-4 text-lg tracking-wide text-[#F4F1EA] sm:pl-9 md:text-xl">
                    {item.tagline}
                  </p>
                  <p className="font-body-lg mt-2.5 text-[#F4F1EA]/70 sm:pl-9">
                    {item.biomechanics}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-4 sm:pl-9">
                    <span className="font-mono-tabular rounded-lg bg-[#141416] px-3 py-1.5 text-xs font-bold text-[#7FA68A]">
                      {item.targetAngle}
                    </span>
                    <Link
                      to={`/studio?exercise=${encodeURIComponent(item.name)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-[#C8B69E] transition-opacity hover:opacity-80"
                    >
                      <span>TRAIN IN STUDIO</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                    </Link>
                  </div>

                  <div className="movement-rule mt-10 h-[1px] w-full bg-[rgba(244,241,234,0.14)]" />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
