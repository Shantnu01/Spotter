import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { ScrollProgressBar } from './ScrollProgressBar'
import { Cursor, Stage } from './ui/motion-cursor'

gsap.registerPlugin(ScrollTrigger)

interface SmoothScrollProviderProps {
  children: ReactNode
}

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const { pathname } = useLocation()
  const { isLight } = useTheme()
  const [finePointer, setFinePointer] = useState(false)

  useEffect(() => {
    setFinePointer(window.matchMedia('(pointer: fine)').matches)

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1,
    })

    lenis.on('scroll', ScrollTrigger.update)

    const updateTicker = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(updateTicker)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(updateTicker)
      lenis.destroy()
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    ScrollTrigger.refresh()
  }, [pathname, isLight])

  return (
    <Stage
      className={`film-grain min-h-screen transition-colors duration-500 ${
        isLight
          ? 'bg-[#FAF8F4] text-[#0B0B0C]'
          : 'bg-[#0B0B0C] text-[#F4F1EA]'
      }`}
    >
      <ScrollProgressBar />
      {finePointer && (
        <Cursor
          fixed
          follow
          magnetic={{ morph: true, snap: 0.35 }}
          className="rounded-full"
          style={{
            width: 16,
            height: 16,
            backgroundColor: isLight ? '#C45B3B' : '#C8B69E',
            mixBlendMode: isLight ? 'normal' : 'difference',
          }}
          variants={{
            default: {
              scale: 1,
              backgroundColor: isLight ? '#C45B3B' : '#C8B69E',
              opacity: 0.9,
            },
            text: {
              backgroundColor: isLight ? '#0B0B0C' : '#F4F1EA',
              opacity: 1,
            },
            magnetic: {
              backgroundColor: isLight
                ? 'rgba(196, 91, 59, 0.16)'
                : 'rgba(200, 182, 158, 0.2)',
              border: isLight
                ? '1.5px solid #C45B3B'
                : '1.5px solid #C8B69E',
              opacity: 1,
            },
            pressed: {
              scale: 0.85,
            },
          }}
        />
      )}
      {children}
    </Stage>
  )
}
