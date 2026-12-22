import gsap from 'gsap'
import { useEffect, useRef, type ReactNode } from 'react'

interface MagneticButtonProps {
  children: ReactNode
  className?: string
  waterColor?: string
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
}

export function MagneticButton({
  children,
  className = '',
  waterColor = '#C8B69E',
  onClick,
  type = 'button',
  disabled = false,
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const el = buttonRef.current
    if (!el || disabled) return

    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      const relX = e.clientX - (rect.left + rect.width / 2)
      const relY = e.clientY - (rect.top + rect.height / 2)
      xTo(relX * 0.22)
      yTo(relY * 0.22)
    }

    const handleLeave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener('mousemove', handleMove)
    el.addEventListener('mouseleave', handleLeave)

    return () => {
      el.removeEventListener('mousemove', handleMove)
      el.removeEventListener('mouseleave', handleLeave)
    }
  }, [disabled])

  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn-water group ${className}`}
    >
      <span className="btn-water-fill" style={{ backgroundColor: waterColor }}>
        <svg
          className="btn-water-wave"
          viewBox="0 0 200 20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,10 Q25,0 50,10 T100,10 T150,10 T200,10 L200,20 L0,20 Z"
            fill={waterColor}
          />
        </svg>
      </span>
      <span className="relative z-10 inline-flex items-center gap-3">
        {children}
      </span>
    </button>
  )
}
