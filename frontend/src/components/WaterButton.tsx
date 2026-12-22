import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function WaterFillLayer({ color = '#C8B69E' }: { color?: string }) {
  return (
    <span className="btn-water-fill" style={{ backgroundColor: color }}>
      <svg
        className="btn-water-wave"
        viewBox="0 0 200 20"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,10 Q25,0 50,10 T100,10 T150,10 T200,10 L200,20 L0,20 Z"
          fill={color}
        />
      </svg>
    </span>
  )
}

export function WaterLink({
  to,
  children,
  className = '',
  waterColor = '#C8B69E',
  dataCursor,
}: {
  to: string
  children: ReactNode
  className?: string
  waterColor?: string
  dataCursor?: string
}) {
  return (
    <Link
      to={to}
      data-cursor={dataCursor}
      className={`btn-water group ${className}`}
    >
      <WaterFillLayer color={waterColor} />
      <span className="relative z-10 inline-flex w-full items-center justify-between gap-2">
        {children}
      </span>
    </Link>
  )
}
