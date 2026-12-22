import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

gsap.registerPlugin(ScrollTrigger)

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const { isLight } = useTheme()

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        },
      )
    })

    return () => ctx.revert()
  }, [pathname, isLight])

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-[60] h-[2px] bg-transparent">
      <div
        ref={barRef}
        style={{ transformOrigin: 'left center', transform: 'scaleX(0)' }}
        className={`h-full w-full transition-colors duration-300 ${
          isLight ? 'bg-[#C45B3B]' : 'bg-[#C8B69E]'
        }`}
      />
    </div>
  )
}
