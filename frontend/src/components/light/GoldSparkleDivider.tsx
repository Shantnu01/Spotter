const GLITTER_SPECKS = [
  { left: '8%', top: '34%', size: 3, delay: '0.1s', dur: '2.2s', star: false },
  { left: '14%', top: '66%', size: 11, delay: '0.7s', dur: '2.8s', star: true },
  { left: '19%', top: '42%', size: 2.5, delay: '1.3s', dur: '1.9s', star: false },
  { left: '24%', top: '58%', size: 3.5, delay: '0.4s', dur: '2.5s', star: false },
  { left: '29%', top: '30%', size: 13, delay: '1.1s', dur: '3.1s', star: true },
  { left: '34%', top: '68%', size: 2.5, delay: '0.2s', dur: '2.1s', star: false },
  { left: '39%', top: '44%', size: 4, delay: '1.6s', dur: '2.7s', star: false },
  { left: '43%', top: '26%', size: 10, delay: '0.9s', dur: '2.4s', star: true },
  { left: '47%', top: '64%', size: 3, delay: '0.5s', dur: '2.0s', star: false },
  { left: '53%', top: '36%', size: 3.5, delay: '1.2s', dur: '2.6s', star: false },
  { left: '57%', top: '70%', size: 11, delay: '0.3s', dur: '2.9s', star: true },
  { left: '61%', top: '40%', size: 2.5, delay: '1.5s', dur: '2.2s', star: false },
  { left: '66%', top: '60%', size: 4, delay: '0.8s', dur: '2.4s', star: false },
  { left: '71%', top: '32%', size: 13, delay: '0.2s', dur: '3.0s', star: true },
  { left: '76%', top: '66%', size: 3, delay: '1.4s', dur: '2.1s', star: false },
  { left: '81%', top: '44%', size: 3.5, delay: '0.6s', dur: '2.5s', star: false },
  { left: '86%', top: '62%', size: 10, delay: '1.0s', dur: '2.7s', star: true },
  { left: '92%', top: '38%', size: 3, delay: '0.3s', dur: '2.3s', star: false },
]

export function GoldSparkleDivider() {
  return (
    <div
      aria-hidden="true"
      className="bg-crumpled-paper relative w-full overflow-hidden py-6 select-none"
    >
      {/* Warm ambient golden dust aura */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 opacity-80"
        style={{
          background:
            'radial-gradient(ellipse 68% 100% at 50% 50%, rgba(212, 175, 55, 0.24) 0%, rgba(247, 227, 150, 0.14) 45%, transparent 78%)',
        }}
      />

      {/* Shimmering metallic gold hairline */}
      <div className="relative mx-auto flex max-w-[1440px] items-center px-6 md:px-12">
        <div className="gold-shimmer-line relative h-[2px] w-full overflow-hidden rounded-full">
          <div className="gold-shimmer-sheen absolute inset-y-0 w-1/3" />
        </div>

        {/* Center 4-point diamond gold crest */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <svg
            viewBox="0 0 28 28"
            className="h-6 w-6 drop-shadow-[0_0_8px_rgba(212,175,55,0.65)]"
          >
            <path
              d="M14,1 L17.2,10.8 L27,14 L17.2,17.2 L14,27 L10.8,17.2 L1,14 L10.8,10.8 Z"
              fill="url(#goldCrestGrad)"
              stroke="#9E7A1E"
              strokeWidth="0.7"
            />
            <defs>
              <linearGradient id="goldCrestGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF3B8" />
                <stop offset="45%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#9A7218" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Twinkling glitter particles & 4-point diamond star glints */}
      <div className="pointer-events-none absolute inset-0 mx-auto max-w-[1440px]">
        {GLITTER_SPECKS.map((sp, i) =>
          sp.star ? (
            <svg
              key={i}
              viewBox="0 0 20 20"
              className="gold-glitter-spark absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: sp.left,
                top: sp.top,
                width: sp.size,
                height: sp.size,
                animationDelay: sp.delay,
                animationDuration: sp.dur,
              }}
            >
              <path
                d="M10,0 L12.2,7.8 L20,10 L12.2,12.2 L10,20 L7.8,12.2 L0,10 L7.8,7.8 Z"
                fill="#F7E396"
              />
            </svg>
          ) : (
            <span
              key={i}
              className="gold-glitter-spark absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: sp.left,
                top: sp.top,
                width: sp.size,
                height: sp.size,
                background:
                  'radial-gradient(circle, #FFF7C8 0%, #D4AF37 65%, rgba(212,175,55,0) 100%)',
                boxShadow: '0 0 6px rgba(212, 175, 55, 0.75)',
                animationDelay: sp.delay,
                animationDuration: sp.dur,
              }}
            />
          ),
        )}
      </div>
    </div>
  )
}
