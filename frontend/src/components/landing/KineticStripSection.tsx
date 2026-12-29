import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)

export function KineticStripSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const trackTopRef = useRef<HTMLDivElement>(null)
  const trackBottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (trackTopRef.current) {
        gsap.to(trackTopRef.current, {
          xPercent: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
        })
      }

      if (trackBottomRef.current) {
        gsap.fromTo(
          trackBottomRef.current,
          { xPercent: -18 },
          {
            xPercent: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          },
        )
      }

      gsap.utils.toArray<HTMLElement>('.diptych-frame').forEach((frame) => {
        gsap.fromTo(
          frame,
          { clipPath: 'inset(10% 0% 10% 0% round 16px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            ease: 'power2.out',
            scrollTrigger: {
              trigger: frame,
              start: 'top 85%',
              end: 'top 35%',
              scrub: true,
            },
          },
        )
        const img = frame.querySelector('img')
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.12, yPercent: -5 },
            {
              scale: 1,
              yPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="bg-arch-grid-dark bg-studio-glow overflow-hidden border-t border-[rgba(244,241,234,0.12)] bg-[#111113] py-24 text-[#F4F1EA] md:py-36"
    >
      {/* Fit-Song inspired dual opposing kinetic marquees */}
      <div
        ref={trackTopRef}
        className="flex w-max items-center gap-10 whitespace-nowrap px-6"
      >
        {[
          'FORM IS NON-NEGOTIABLE',
          'BUILT FOR HEAVY IRON',
          'ZERO HALF REPS',
          'FORM IS NON-NEGOTIABLE',
          'BUILT FOR HEAVY IRON',
        ].map((phrase, idx) => (
          <div key={idx} className="flex items-center gap-10">
            <span className="font-block text-[clamp(2.2rem,5vw,4.6rem)] text-[#F4F1EA]">
              {phrase}
            </span>
            <span className="h-3 w-3 rounded-full bg-[#C8B69E]" />
          </div>
        ))}
      </div>

      <div
        ref={trackBottomRef}
        className="mt-3 flex w-max items-center gap-10 whitespace-nowrap px-6"
      >
        {[
          'TRAIN WITH INTENT',
          'VERIFIED DEPTH',
          'SYMMETRY UNDER LOAD',
          'TRAIN WITH INTENT',
          'VERIFIED DEPTH',
        ].map((phrase, idx) => (
          <div key={idx} className="flex items-center gap-10">
            <span className="font-block text-[clamp(2.2rem,5vw,4.6rem)] text-[#C8B69E]">
              {phrase}
            </span>
            <span className="h-3 w-3 rounded-full bg-[#F4F1EA]" />
          </div>
        ))}
      </div>

      {/* Editorial diptych with Phive-style clip-path reveal + parallax */}
      <div className="mx-auto mt-20 grid max-w-[1440px] grid-cols-1 gap-8 px-6 md:grid-cols-12 md:px-12">
        <div className="md:col-span-7">
          <div className="diptych-frame aspect-[16/10] overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.14)] bg-[#141416]">
            <img
              src="/media/studio-interior.jpg"
              alt="Minimalist luxury gym interior"
              className="editorial-photo h-full w-full object-cover object-center"
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em] text-[#9E998E]">
            <span>04 — ARCHITECTURAL TRAINING FLOOR</span>
            <span className="font-mono-tabular text-[#C8B69E]">24/7 TELEMETRY</span>
          </div>
        </div>

        <div className="flex flex-col justify-between md:col-span-5">
          <div className="diptych-frame aspect-[4/3] overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.14)] bg-[#141416]">
            <img
              src="/media/spotter-session.jpg"
              alt="Spotter guided heavy barbell session"
              className="editorial-photo-mono h-full w-full object-cover object-center"
            />
          </div>
          <div className="mt-8 border-t border-[rgba(244,241,234,0.14)] pt-6">
            <p className="font-grotesk-bold text-xl uppercase leading-snug text-[#F4F1EA] md:text-2xl">
              “A SPOTTER DOESN’T LIFT THE BAR FOR YOU. A SPOTTER GUARDS YOUR FORM
              WHEN FATIGUE ARRIVES.”
            </p>
            <p className="text-label-bold mt-3 text-[#C8B69E]">
              SPOTTER CLUB STANDARD
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
