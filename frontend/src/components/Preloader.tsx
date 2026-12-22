import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'

const CUES = ['CALIBRATING STANCE', 'VERIFYING DEPTH', 'READY FOR IRON']

export function Preloader() {
  const { isLight } = useTheme()
  const overlayRef = useRef<HTMLDivElement>(null)
  const [percent, setPercent] = useState(0)
  const [cueIdx, setCueIdx] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (done) return
    const overlay = overlayRef.current
    if (!overlay) return

    const counter = { val: 0 }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => setDone(true),
      })

      tl.to(counter, {
        val: 100,
        duration: 1.25,
        ease: 'power2.inOut',
        onUpdate: () => {
          const rounded = Math.round(counter.val)
          setPercent(rounded)
          if (rounded >= 70) setCueIdx(2)
          else if (rounded >= 35) setCueIdx(1)
          else setCueIdx(0)
        },
      }).to(
        overlay,
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.65,
          ease: 'power4.inOut',
        },
        '+=0.1',
      )
    }, overlayRef)

    return () => ctx.revert()
  }, [done])

  if (done) return null

  const radius = 52
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (percent / 100) * circumference

  return (
    <div
      ref={overlayRef}
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      className={`fixed inset-0 z-[120] flex flex-col justify-between px-6 py-10 md:px-12 md:py-12 ${
        isLight
          ? 'bg-arch-grid-light bg-[#FAF8F4] text-[#0B0B0C]'
          : 'bg-arch-grid-dark bg-studio-glow bg-[#0B0B0C] text-[#F4F1EA]'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-current/15 pb-5">
        <span className="font-block text-xl tracking-[0.16em]">SPOTTER</span>
        <span
          className={`font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] ${
            isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
          }`}
        >
          BIOMECHANICS STUDIO
        </span>
      </div>

      {/* Center Athletic Cue + Circular Calibration Ring */}
      <div className="my-auto flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p
            className={`text-label-bold mb-4 ${
              isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
            }`}
          >
            SYSTEM INITIALIZATION
          </p>
          <h2 className="font-block text-[clamp(2.2rem,5.5vw,4.8rem)] leading-[0.9]">
            {CUES[cueIdx]}
          </h2>
          <div className="mt-8 h-[2px] w-full max-w-xl overflow-hidden bg-current/15">
            <div
              className={`h-full transition-all duration-75 ${
                isLight ? 'bg-[#C45B3B]' : 'bg-[#C8B69E]'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Circular Telemetry Ring */}
        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.14"
              strokeWidth="2.5"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={isLight ? '#C45B3B' : '#C8B69E'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="font-mono-tabular absolute text-sm font-bold">
            {percent}%
          </span>
        </div>
      </div>

      {/* Bottom Oversized Tabular Counter */}
      <div className="flex items-end justify-between border-t border-current/15 pt-5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] opacity-65">
          FORM IS NON-NEGOTIABLE
        </span>
        <span className="font-block font-mono-tabular text-[clamp(3rem,8vw,6.5rem)] leading-none">
          {String(percent).padStart(3, '0')}%
        </span>
      </div>
    </div>
  )
}
