import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useId, useRef, type ReactNode } from 'react'

gsap.registerPlugin(ScrollTrigger)

interface ExperimentalDoorSectionProps {
  children: ReactNode
  label?: string
}

/**
 * Hand-drawn 3-year-old style graphite + colored-pencil gym doodles
 * (wobbly dumbbells, crooked barbell weights, flexing bodybuilder & wrestler)
 * with messy scribble fills slightly outside the lines.
 */
function KidPencilGymDoodles({
  side,
}: {
  side: 'left' | 'right' | 'full'
}) {
  const uid = useId().replace(/:/g, '')
  const filterId = `pencil-wobble-${uid}`

  return (
    <svg
      viewBox={side === 'full' ? '0 0 1200 420' : '0 0 600 460'}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    >
      <defs>
        <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="3"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="3.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>

      <g filter={`url(#${filterId})`} strokeLinecap="round" strokeLinejoin="round">
        {/* LEFT DOOR / LEFT HALF: Flexing Bodybuilder + Dumbbell */}
        {(side === 'left' || side === 'full') && (
          <g transform={side === 'full' ? 'translate(40, 20)' : 'translate(35, 30)'}>
            {/* Messy colored-pencil zig-zag fills (outside the lines like a 3-yr-old!) */}
            {/* Bodybuilder torso & shorts scribble */}
            <path
              d="M142,162 L212,158 L148,180 L216,178 L152,202 L208,200 L156,224 L204,220"
              fill="none"
              stroke="#C45B3B"
              strokeOpacity="0.48"
              strokeWidth="16"
            />
            <path
              d="M146,232 L205,229 L150,250 L202,248 L152,266 L196,265"
              fill="none"
              stroke="#5B7A96"
              strokeOpacity="0.52"
              strokeWidth="15"
            />
            {/* Big bumpy bicep scribbles */}
            <path
              d="M84,140 L118,136 L88,156 L124,154 M232,135 L270,132 L236,152 L272,150"
              fill="none"
              stroke="#D99B52"
              strokeOpacity="0.48"
              strokeWidth="18"
            />
            {/* Head scribble */}
            <path
              d="M158,92 L198,95 L155,112 L202,114 L162,130 L195,129"
              fill="none"
              stroke="#D99B52"
              strokeOpacity="0.38"
              strokeWidth="14"
            />

            {/* Graphite pencil outline: goofy flexing bodybuilder */}
            <path
              d="M155,95 C150,74 198,72 202,98 C206,126 190,140 176,140 C160,140 154,122 155,95 Z"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />
            {/* Messy hair spikes + crooked smiley */}
            <path
              d="M162,78 L156,64 L170,74 L178,60 L185,74 L197,65 L193,80 M169,102 L171,104 M186,101 L188,103 M168,120 Q179,129 190,118"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="2.8"
            />
            {/* Flexed arms & giant muscles */}
            <path
              d="M154,156 C132,148 118,128 96,136 C78,143 82,168 104,164 C118,162 126,174 146,172 M96,136 L94,104 C93,94 108,94 107,108 L104,138"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />
            <path
              d="M204,154 C228,144 244,125 266,134 C282,141 278,166 256,162 C240,160 230,174 208,170 M265,134 L268,100 C269,90 254,91 255,105 L258,136"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />
            {/* Torso + shorts + stick-ish legs */}
            <path
              d="M146,168 L152,232 L204,230 L208,168 Z M152,232 L148,268 L174,266 L178,246 L184,267 L206,264 L204,230"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.1"
            />
            <path
              d="M158,268 L154,330 L138,334 M194,266 L202,328 L218,331"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.4"
            />

            {/* Wobbly Dumbbell below/beside */}
            <g transform="translate(310, 220) rotate(-14)">
              <path
                d="M14,26 L44,24 L12,48 L48,46 M124,22 L156,24 L122,48 L154,46"
                fill="none"
                stroke="#7FA68A"
                strokeOpacity="0.6"
                strokeWidth="16"
              />
              <path
                d="M18,16 C6,16 4,58 20,58 C34,58 34,16 18,16 Z M36,20 C27,20 26,54 37,54 C48,54 47,20 36,20 Z"
                fill="none"
                stroke="#2C2A27"
                strokeWidth="3"
              />
              <path
                d="M46,35 L122,36"
                fill="none"
                stroke="#2C2A27"
                strokeWidth="5.5"
              />
              <path
                d="M132,16 C120,16 118,58 134,58 C148,58 148,16 132,16 Z M149,19 C140,19 139,55 150,55 C161,55 160,19 149,19 Z"
                fill="none"
                stroke="#2C2A27"
                strokeWidth="3"
              />
            </g>

            {/* Crooked crayon stars & scribbled "HEAVY!" */}
            <path
              d="M72,250 L79,232 L86,251 L67,239 L91,239 Z"
              fill="none"
              stroke="#C45B3B"
              strokeWidth="2.8"
            />
            <path
              d="M350,118 L355,144 M352,131 L368,129 M369,117 L371,143 M384,122 L383,142 L398,140 M384,132 L394,131 M384,122 L396,121"
              fill="none"
              stroke="#2C2A27"
              strokeOpacity="0.65"
              strokeWidth="2.5"
            />
          </g>
        )}

        {/* RIGHT DOOR / RIGHT HALF: Wrestler + Heavy Barbell Weights */}
        {(side === 'right' || side === 'full') && (
          <g transform={side === 'full' ? 'translate(620, 15)' : 'translate(40, 25)'}>
            {/* Messy colored-pencil scribbles for Barbell Plates & Wrestler Singlet */}
            <path
              d="M66,96 L104,92 L62,126 L108,124 M346,94 L388,92 L344,126 L390,124"
              fill="none"
              stroke="#C45B3B"
              strokeOpacity="0.52"
              strokeWidth="20"
            />
            {/* Wrestler singlet scribble */}
            <path
              d="M192,226 L258,224 L196,246 L262,244 L194,268 L256,266 L198,288 L250,286"
              fill="none"
              stroke="#7FA68A"
              strokeOpacity="0.56"
              strokeWidth="18"
            />
            {/* Wrestler mask/headgear scribble */}
            <path
              d="M204,158 L244,155 L202,174 L246,172"
              fill="none"
              stroke="#D99B52"
              strokeOpacity="0.55"
              strokeWidth="14"
            />

            {/* Graphite outline: Big crooked overhead barbell with lopsided plates */}
            <path
              d="M48,112 L404,108"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="5"
            />
            {/* Left plates */}
            <ellipse
              cx="78"
              cy="112"
              rx="18"
              ry="42"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />
            <ellipse
              cx="98"
              cy="112"
              rx="13"
              ry="31"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3"
            />
            {/* Right plates */}
            <ellipse
              cx="354"
              cy="109"
              rx="13"
              ry="31"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3"
            />
            <ellipse
              cx="374"
              cy="108"
              rx="19"
              ry="43"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />

            {/* Wrestler holding the barbell overhead */}
            <path
              d="M202,176 C196,152 246,150 248,176 C250,198 238,208 224,208 C210,208 202,196 202,176 Z"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />
            {/* Wrestler ear-guards + determined eyebrows + grin */}
            <path
              d="M196,174 C188,174 188,190 198,189 M250,173 C258,173 258,189 249,188 M212,175 L220,179 M238,174 L230,179 M215,193 Q226,199 237,192"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="2.8"
            />
            {/* Arms reaching up to bar */}
            <path
              d="M192,222 L152,166 L158,112 M258,220 L298,162 L292,110"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.4"
            />
            {/* Wrestler singlet torso + wide stance */}
            <path
              d="M192,222 L194,294 L218,292 L224,274 L232,292 L254,290 L258,220 Z"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.2"
            />
            <path
              d="M202,294 L182,362 L162,364 M244,291 L268,360 L288,362"
              fill="none"
              stroke="#2C2A27"
              strokeWidth="3.6"
            />

            {/* Messy crayon lightning bolt & "100" scribble */}
            <path
              d="M108,246 L94,274 L112,272 L96,302"
              fill="none"
              stroke="#D99B52"
              strokeWidth="3.8"
            />
            <path
              d="M344,240 L345,270 M362,244 C355,244 354,268 364,268 C374,268 373,244 362,244 Z M386,243 C379,243 378,267 388,267 C398,267 397,243 386,243 Z"
              fill="none"
              stroke="#5B7A96"
              strokeWidth="3"
            />
          </g>
        )}
      </g>
    </svg>
  )
}

/**
 * Experimental 4cs-ad.co.jp inspired 3D dual-door split section reveal.
 * Two contrasting sage/parchment crumpled-paper doors covered in 3-year-old
 * colored-pencil gym doodles hinge open in 3D perspective on scroll.
 */
export function ExperimentalDoorReveal({
  children,
  label = '03 — STUDIO STANDARD',
}: ExperimentalDoorSectionProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const leftDoorRef = useRef<HTMLDivElement>(null)
  const rightDoorRef = useRef<HTMLDivElement>(null)
  const seamRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const leftDoor = leftDoorRef.current
    const rightDoor = rightDoorRef.current
    const seam = seamRef.current
    if (!wrap || !leftDoor || !rightDoor || !seam) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      gsap.set([leftDoor, rightDoor, seam], { display: 'none' })
      return
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: 'top 15%',
          toggleActions: 'play none none reverse',
        },
      })

      tl.to(seam, { opacity: 0, scaleY: 0, duration: 0.22, ease: 'power2.out' }, 0)
        .fromTo(
          leftDoor,
          { rotateY: 0, xPercent: 0, opacity: 1 },
          {
            rotateY: -96,
            xPercent: -12,
            opacity: 0,
            duration: 0.95,
            ease: 'power3.inOut',
          },
          0.05,
        )
        .fromTo(
          rightDoor,
          { rotateY: 0, xPercent: 0, opacity: 1 },
          {
            rotateY: 96,
            xPercent: 12,
            opacity: 0,
            duration: 0.95,
            ease: 'power3.inOut',
          },
          0.05,
        )
    }, wrapRef)

    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={wrapRef}
      className="relative"
    >
      {children}

      {/* 3D Split Doors Overlay with Contrasting Theme Paper + Kid Pencil Art */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
      >
        <div
          className="sticky top-0 flex h-[100dvh] w-full overflow-hidden"
          style={{ perspective: '1600px', transformStyle: 'preserve-3d' }}
        >
          <div
            ref={leftDoorRef}
            style={{ backgroundColor: '#DFE5C4' }}
            className="bg-crumpled-paper relative h-full w-1/2 origin-left overflow-hidden border-r border-[rgba(11,11,12,0.22)] shadow-[12px_0_32px_rgba(11,11,12,0.14)]"
          >
            <KidPencilGymDoodles side="left" />
            <span className="font-mono-tabular absolute right-6 bottom-6 z-10 text-[10px] font-bold uppercase tracking-[0.22em] text-[#0B0B0C]/60">
              {label}
            </span>
          </div>

          <div
            ref={rightDoorRef}
            style={{ backgroundColor: '#E9DFC8' }}
            className="bg-crumpled-paper relative h-full w-1/2 origin-right overflow-hidden border-l border-[rgba(11,11,12,0.22)] shadow-[-12px_0_32px_rgba(11,11,12,0.14)]"
          >
            <KidPencilGymDoodles side="right" />
            <span className="font-mono-tabular absolute bottom-6 left-6 z-10 text-[10px] font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
              OPENING
            </span>
          </div>

          {/* Center architectural crosshair seam */}
          <div
            ref={seamRef}
            className="absolute top-1/2 left-1/2 h-24 w-[1px] -translate-x-1/2 -translate-y-1/2 bg-[#C45B3B]/75"
          />
        </div>
      </div>
    </div>
  )
}

/**
 * Experimental 4cs-ad.co.jp inspired jagged paper-tear reveal.
 * Tinted parchment-sage paper with 3-year-old colored-pencil gym doodles lifts away on scroll.
 */
export function ExperimentalPaperTearReveal({
  children,
}: {
  children: ReactNode
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const maskRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const mask = maskRef.current
    if (!wrap || !mask) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      gsap.set(mask, { display: 'none' })
      return
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        mask,
        { yPercent: 0 },
        {
          yPercent: -115,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 90%',
            end: 'top 25%',
            scrub: 0.4,
          },
        },
      )
    }, wrapRef)

    return () => ctx.revert()
  }, [])

  return (
    <div ref={wrapRef} className="relative overflow-hidden">
      {children}

      {/* Jagged torn-paper curtain with 3-yr-old colored-pencil gym doodles */}
      <div
        ref={maskRef}
        aria-hidden="true"
        className="bg-folded-kraft pointer-events-none absolute -top-6 right-0 bottom-0 left-0 z-20 overflow-hidden border-b-2 border-[#C45B3B]/55"
        style={{
          clipPath:
            'polygon(0% 0%, 100% 0%, 100% 92%, 91% 97%, 83% 91%, 74% 98%, 65% 92%, 56% 99%, 47% 91%, 38% 97%, 29% 92%, 20% 98%, 11% 92%, 0% 96%)',
        }}
      >
        <KidPencilGymDoodles side="full" />
      </div>
    </div>
  )
}
