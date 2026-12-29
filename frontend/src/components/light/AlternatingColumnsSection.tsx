import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, type ReactNode } from 'react'
import { PaintSplashes } from './PaintSplashes'
import { TextHighlighter } from './TextHighlighter'

gsap.registerPlugin(ScrollTrigger)

interface AlternatingBlock {
  id: string
  dataLabel: string
  metric: string
  metricTitle: string
  category: string
  paperColor: string
  leftNote: ReactNode
  rightNote: ReactNode
  reverse?: boolean
}

const ALTERNATING_BLOCKS: AlternatingBlock[] = [
  {
    id: '01',
    dataLabel: 'Data 01 — DEPTH LOCK',
    metric: '98.4%',
    metricTitle: 'VERIFIED FULL-ROM REPS',
    category: 'BARBELL & SQUAT BIOMECHANICS',
    paperColor: '#F3EFE2',
    leftNote: (
      <>
        Real-time hip-crease and knee-tracking telemetry locks out{' '}
        <TextHighlighter tone="terracotta">
          half-reps before they ever count
        </TextHighlighter>{' '}
        toward your set.
      </>
    ),
    rightNote:
      'Athletes hit consistent competition-grade depth across every heavy working set without guesswork.',
    reverse: false,
  },
  {
    id: '02',
    dataLabel: 'Data 02 — POWER OUTPUT',
    metric: '+42%',
    metricTitle: 'BILATERAL FORCE GAIN',
    category: 'ECCENTRIC TEMPO & SYMMETRY',
    paperColor: '#EAD5CA',
    leftNote:
      'Bilateral bar-path balance monitors left/right drive drift the moment fatigue sets in on peak loads.',
    rightNote: (
      <>
        Controlled <TextHighlighter tone="amber">3-second lowering</TextHighlighter>{' '}
        builds tendon resilience and explosive concentric lockout speed.
      </>
    ),
    reverse: true,
  },
  {
    id: '03',
    dataLabel: 'Data 03 — REP VELOCITY',
    metric: '3.2×',
    metricTitle: 'CLEAN LOCKOUT CONSISTENCY',
    category: 'CONDITIONING PRECISION',
    paperColor: '#DCE4D3',
    leftNote:
      'Rest intervals and velocity-loss thresholds adapt automatically between high-output compound sets.',
    rightNote: (
      <>
        Every verified rep is archived cleanly to your studio history with{' '}
        <TextHighlighter tone="terracotta">zero ego lifting</TextHighlighter>.
      </>
    ),
    reverse: false,
  },
]

export function AlternatingColumnsSection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const blocks = el.querySelectorAll<HTMLElement>('.alt-col-blk')

      blocks.forEach((blk) => {
        const topLine = blk.querySelector<HTMLElement>('.alt-line-t')
        const botLine = blk.querySelector<HTMLElement>('.alt-line-b')
        const leftLine = blk.querySelector<HTMLElement>('.alt-line-l')
        const rightLine = blk.querySelector<HTMLElement>('.alt-line-r')
        const colLeftSlot = blk.querySelector<HTMLElement>('.alt-slot-left')
        const colRightSlot = blk.querySelector<HTMLElement>('.alt-slot-right')

        if (reduced) {
          gsap.set([topLine, botLine, leftLine, rightLine, colLeftSlot, colRightSlot], {
            clearProps: 'all',
            opacity: 1,
          })
          return
        }

        const isDesktop = window.innerWidth >= 1024
        const offset = isDesktop ? 64 : 28

        // Hairline crosshair frame draw-in (L->R, R->L, T->B, B->T)
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: blk,
            start: 'top 82%',
            once: true,
          },
        })

        tl.fromTo(
          topLine,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.75, ease: 'power3.out' },
          0,
        )
          .fromTo(
            botLine,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.75, ease: 'power3.out' },
            0.08,
          )
          .fromTo(
            leftLine,
            { scaleY: 0 },
            { scaleY: 1, duration: 0.7, ease: 'power3.out' },
            0.12,
          )
          .fromTo(
            rightLine,
            { scaleY: 0 },
            { scaleY: 1, duration: 0.7, ease: 'power3.out' },
            0.16,
          )

        // Left visual slot enters Right->Left (+offset -> 0)
        if (colLeftSlot) {
          tl.fromTo(
            colLeftSlot,
            { x: offset, opacity: 0, filter: 'blur(8px)' },
            {
              x: 0,
              opacity: 1,
              filter: 'blur(0px)',
              duration: 0.95,
              ease: 'power3.out',
            },
            0.22,
          )
        }

        // Right visual slot enters Left->Right (-offset -> 0)
        if (colRightSlot) {
          tl.fromTo(
            colRightSlot,
            { x: -offset, opacity: 0, filter: 'blur(8px)' },
            {
              x: 0,
              opacity: 1,
              filter: 'blur(0px)',
              duration: 0.95,
              ease: 'power3.out',
            },
            0.3,
          )
        }

        // Subtle opposing scroll-scrubbed drift on desktop
        if (isDesktop && colLeftSlot && colRightSlot) {
          gsap.to(colLeftSlot.querySelector('.alt-drift-inner'), {
            x: -16,
            ease: 'none',
            scrollTrigger: {
              trigger: blk,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          })
          gsap.to(colRightSlot.querySelector('.alt-drift-inner'), {
            x: 16,
            ease: 'none',
            scrollTrigger: {
              trigger: blk,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          })
        }
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="bg-folded-kraft relative border-t border-[rgba(11,11,12,0.16)] py-24 md:py-32 overflow-x-clip"
    >
      <PaintSplashes zone="telemetry" />
      <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-label-bold text-[#C45B3B]">
              04 — VERIFIED TELEMETRY
            </p>
            <h2 className="font-block mt-3 text-[clamp(2rem,4vw,3.4rem)] leading-[0.96] text-[#0B0B0C]">
              MEASURED <TextHighlighter tone="amber">UNDER LOAD.</TextHighlighter>
            </h2>
          </div>
          <p className="font-body-lg max-w-md text-[#0B0B0C]/75">
            Opposing column telemetry pairs raw output numbers with exact
            biomechanical execution across every set.
          </p>
        </div>

        <div className="space-y-16 md:space-y-24">
          {ALTERNATING_BLOCKS.map((item) => {
            const metricColumn = (
              <div className="alt-drift-inner flex flex-col justify-center">
                <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
                  {item.dataLabel}
                </span>
                <p className="font-block mt-3 text-[clamp(3.2rem,7.2vw,6.4rem)] leading-[0.9] text-[#0B0B0C]">
                  {item.metric}
                </p>
                <p className="text-label-bold mt-4 text-[#0B0B0C]/80">
                  {item.metricTitle}
                </p>
              </div>
            )

            const detailColumn = (
              <div className="alt-drift-inner flex flex-col justify-center">
                <h3 className="font-block text-[clamp(1.35rem,2.3vw,2.1rem)] leading-[1.05] text-[#0B0B0C]">
                  {item.category}
                </h3>
                <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[rgba(11,11,12,0.12)] pt-6 sm:grid-cols-2">
                  <p className="font-body-lg text-[#0B0B0C]/75">
                    {item.leftNote}
                  </p>
                  <p className="font-body-lg text-[#0B0B0C]/75">
                    {item.rightNote}
                  </p>
                </div>
              </div>
            )

            return (
              <div
                key={item.id}
                style={{ backgroundColor: item.paperColor }}
                className="alt-col-blk bg-normal-paper relative px-6 py-12 shadow-[0_12px_32px_rgba(44,30,14,0.10)] md:px-12 md:py-16"
              >
                {/* 4cs-ad style extended architectural crosshair hairlines */}
                <span
                  aria-hidden="true"
                  className="alt-line-t pointer-events-none absolute top-0 -right-4 -left-4 h-[1px] origin-left bg-[rgba(11,11,12,0.2)]"
                />
                <span
                  aria-hidden="true"
                  className="alt-line-b pointer-events-none absolute bottom-0 -right-4 -left-4 h-[1px] origin-right bg-[rgba(11,11,12,0.2)]"
                />
                <span
                  aria-hidden="true"
                  className="alt-line-l pointer-events-none absolute -top-4 -bottom-4 left-0 w-[1px] origin-top bg-[rgba(11,11,12,0.2)]"
                />
                <span
                  aria-hidden="true"
                  className="alt-line-r pointer-events-none absolute -top-4 right-0 -bottom-4 w-[1px] origin-bottom bg-[rgba(11,11,12,0.2)]"
                />

                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
                  {/* Visual Left Slot (slides R->L) */}
                  <div className="alt-slot-left">
                    {item.reverse ? detailColumn : metricColumn}
                  </div>

                  {/* Visual Right Slot (slides L->R) */}
                  <div className="alt-slot-right">
                    {item.reverse ? metricColumn : detailColumn}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
