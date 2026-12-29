/**
 * Organic falling-drop paint splatters (central splash puddle + radial impact
 * arms + scattered satellite micro-droplets) placed at asymmetric spots.
 */
interface SplashSpec {
  id: string
  className: string
  color: string
  opacity: number
  rotate: number
  scale: number
  variant: 0 | 1 | 2
}

const SPLASH_PATHS = [
  // Variant 0: classic high-drop radial splatter with flying micro-droplets
  {
    core: 'M48,42 C56,36 66,40 69,48 C74,56 68,67 58,70 C48,74 37,69 34,59 C31,49 38,44 48,42 Z M52,38 L55,14 M64,45 L88,32 M69,56 L92,62 M58,68 L64,92 M42,66 L24,84 M35,52 L14,47 M41,42 L26,22',
    drops: [
      { cx: 56, cy: 8, r: 2.8 },
      { cx: 95, cy: 27, r: 2.2 },
      { cx: 96, cy: 65, r: 1.9 },
      { cx: 68, cy: 96, r: 2.4 },
      { cx: 18, cy: 89, r: 2.1 },
      { cx: 9, cy: 44, r: 2.5 },
      { cx: 21, cy: 16, r: 1.8 },
      { cx: 81, cy: 14, r: 1.4 },
    ],
  },
  // Variant 1: off-center angled drop impact with long streak & fine mist
  {
    core: 'M44,46 C54,42 63,46 65,55 C67,64 59,72 49,71 C39,70 34,61 36,52 C38,47 40,47 44,46 Z M46,44 L34,12 M58,46 L78,24 M64,57 L90,54 M54,70 L66,94 M38,64 L16,74 M37,51 L19,35',
    drops: [
      { cx: 30, cy: 6, r: 3.1 },
      { cx: 84, cy: 18, r: 2.0 },
      { cx: 96, cy: 52, r: 2.3 },
      { cx: 71, cy: 98, r: 1.7 },
      { cx: 11, cy: 78, r: 2.6 },
      { cx: 13, cy: 31, r: 1.6 },
      { cx: 48, cy: 19, r: 1.3 },
    ],
  },
  // Variant 2: compact heavy blot with double-droplet tail
  {
    core: 'M50,44 C60,44 67,52 65,61 C63,70 53,75 44,71 C35,67 33,57 38,49 C42,45 45,44 50,44 Z M53,43 L62,19 M65,54 L87,46 M59,68 L77,86 M42,70 L31,91 M36,56 L15,59 M42,46 L29,26',
    drops: [
      { cx: 65, cy: 12, r: 2.7 },
      { cx: 93, cy: 43, r: 2.1 },
      { cx: 83, cy: 91, r: 2.5 },
      { cx: 26, cy: 96, r: 1.9 },
      { cx: 9, cy: 60, r: 2.2 },
      { cx: 24, cy: 20, r: 1.8 },
      { cx: 77, cy: 71, r: 1.4 },
    ],
  },
] as const

const SECTION_SPLASHES: Record<'studio' | 'telemetry' | 'footer', SplashSpec[]> = {
  studio: [
    {
      id: 'st-1',
      className: 'top-8 left-[6%] w-20 md:w-24',
      color: '#C45B3B',
      opacity: 0.28,
      rotate: -18,
      scale: 1,
      variant: 0,
    },
    {
      id: 'st-2',
      className: 'bottom-10 right-[10%] w-16 md:w-20',
      color: '#2C2A27',
      opacity: 0.16,
      rotate: 42,
      scale: 0.9,
      variant: 1,
    },
    {
      id: 'st-3',
      className: 'top-1/2 left-[41%] w-14 md:w-16',
      color: '#D99B52',
      opacity: 0.26,
      rotate: 105,
      scale: 0.85,
      variant: 2,
    },
  ],
  telemetry: [
    {
      id: 'tel-1',
      className: 'top-10 right-[7%] w-24 md:w-28',
      color: '#C45B3B',
      opacity: 0.34,
      rotate: 22,
      scale: 1.05,
      variant: 1,
    },
    {
      id: 'tel-2',
      className: 'top-[44%] left-[3%] w-16 md:w-20',
      color: '#2C2A27',
      opacity: 0.18,
      rotate: -55,
      scale: 0.92,
      variant: 0,
    },
    {
      id: 'tel-3',
      className: 'bottom-14 right-[22%] w-20 md:w-24',
      color: '#D99B52',
      opacity: 0.28,
      rotate: 148,
      scale: 1,
      variant: 2,
    },
    {
      id: 'tel-4',
      className: 'bottom-28 left-[36%] w-14 md:w-16',
      color: '#7FA68A',
      opacity: 0.3,
      rotate: -12,
      scale: 0.85,
      variant: 0,
    },
  ],
  footer: [
    {
      id: 'ft-1',
      className: 'top-10 left-[14%] w-20 md:w-24',
      color: '#C45B3B',
      opacity: 0.26,
      rotate: 64,
      scale: 1,
      variant: 2,
    },
    {
      id: 'ft-2',
      className: 'bottom-24 right-[8%] w-16 md:w-20',
      color: '#2C2A27',
      opacity: 0.16,
      rotate: -34,
      scale: 0.95,
      variant: 1,
    },
  ],
}

export function PaintSplashes({
  zone,
}: {
  zone: 'studio' | 'telemetry' | 'footer'
}) {
  const specs = SECTION_SPLASHES[zone]
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {specs.map((sp) => {
        const shape = SPLASH_PATHS[sp.variant]
        return (
          <svg
            key={sp.id}
            viewBox="0 0 104 104"
            className={`absolute h-auto mix-blend-multiply ${sp.className}`}
            style={{
              opacity: sp.opacity,
              transform: `rotate(${sp.rotate}deg) scale(${sp.scale})`,
            }}
          >
            <path
              d={shape.core}
              fill={sp.color}
              stroke={sp.color}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {shape.drops.map((d, i) => (
              <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill={sp.color} />
            ))}
          </svg>
        )
      })}
    </div>
  )
}
