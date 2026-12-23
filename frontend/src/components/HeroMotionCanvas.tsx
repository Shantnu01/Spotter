import { useEffect, useRef } from 'react'
import { useTheme } from '../context/ThemeContext'

export function HeroMotionCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { isLight } = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let time = 0

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = parent.clientWidth * dpr
      canvas.height = parent.clientHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      const parent = canvas.parentElement
      const w = parent?.clientWidth ?? window.innerWidth
      const h = parent?.clientHeight ?? window.innerHeight
      time += 0.008

      ctx.clearRect(0, 0, w, h)

      const lineColor = isLight
        ? 'rgba(196, 91, 59, 0.12)'
        : 'rgba(200, 182, 158, 0.14)'
      const accentColor = isLight
        ? 'rgba(11, 11, 12, 0.08)'
        : 'rgba(244, 241, 234, 0.08)'

      // Draw 6 flowing kinetic contour waves
      for (let i = 0; i < 6; i++) {
        ctx.beginPath()
        ctx.strokeStyle = i % 2 === 0 ? lineColor : accentColor
        ctx.lineWidth = i === 0 ? 1.5 : 1

        const baseY = h * (0.28 + i * 0.1)
        for (let x = 0; x <= w; x += 24) {
          const y =
            baseY +
            Math.sin(x * 0.0032 + time + i * 0.7) * (28 + i * 6) +
            Math.cos(x * 0.0018 - time * 0.6) * 16
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [isLight])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
    />
  )
}
