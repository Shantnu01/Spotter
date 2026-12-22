import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState<string | null>(null)
  const [active, setActive] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const { isLight } = useTheme()

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches
    if (!isFinePointer) return
    setEnabled(true)

    const dot = dotRef.current
    const ring = ringRef.current
    if (!dot || !ring) return

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' })
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' })
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.3, ease: 'power3.out' })
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.3, ease: 'power3.out' })

    const onMove = (e: MouseEvent) => {
      dotX(e.clientX)
      dotY(e.clientY)
      ringX(e.clientX)
      ringY(e.clientY)

      const target = e.target as HTMLElement | null
      const cursorTarget = target?.closest<HTMLElement>('[data-cursor]')
      if (cursorTarget) {
        setLabel(cursorTarget.dataset.cursor ?? null)
        setActive(true)
        return
      }

      const interactive = target?.closest('a, button')
      if (interactive) {
        setLabel(null)
        setActive(true)
        return
      }

      setLabel(null)
      setActive(false)
    }

    const onLeave = () => {
      gsap.to([dot, ring], { opacity: 0, duration: 0.2 })
    }

    const onEnter = () => {
      gsap.to([dot, ring], { opacity: 1, duration: 0.2 })
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    document.addEventListener('mouseenter', onEnter)

    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('mouseenter', onEnter)
    }
  }, [])

  if (!enabled) return null

  return (
    <>
      {/* Lagging Outer Ring / Contextual Label Pill */}
      <div
        ref={ringRef}
        style={{ transform: 'translate(-50%, -50%)' }}
        className={`pointer-events-none fixed top-0 left-0 z-[100] flex items-center justify-center rounded-full transition-[width,height,background-color,border-color] duration-200 ease-out ${
          label
            ? isLight
              ? 'h-[68px] w-[68px] bg-[#C45B3B] text-white shadow-lg'
              : 'h-[68px] w-[68px] bg-[#C8B69E] text-[#0B0B0C] shadow-lg'
            : active
              ? isLight
                ? 'h-12 w-12 border-2 border-[#C45B3B] bg-[#C45B3B]/10'
                : 'h-12 w-12 border-2 border-[#C8B69E] bg-[#C8B69E]/15'
              : isLight
                ? 'h-9 w-9 border border-[#0B0B0C]/45 bg-transparent'
                : 'h-9 w-9 border border-[#C8B69E]/55 bg-transparent'
        }`}
      >
        {label && (
          <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em]">
            {label}
          </span>
        )}
      </div>

      {/* Fast Precision Center Dot */}
      <div
        ref={dotRef}
        style={{ transform: 'translate(-50%, -50%)' }}
        className={`pointer-events-none fixed top-0 left-0 z-[101] rounded-full transition-opacity duration-150 ${
          label ? 'opacity-0' : 'opacity-100'
        } ${
          isLight ? 'h-2 w-2 bg-[#0B0B0C]' : 'h-2 w-2 bg-[#F4F1EA]'
        }`}
      />
    </>
  )
}
