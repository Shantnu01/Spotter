import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  motion,
  useMotionValue,
  useSpring,
  type Variants,
} from 'motion/react'

function usePointerPosition() {
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [x, y])

  return { x, y }
}

type Kind = 'default' | 'text' | 'magnetic'

type CursorState = {
  stageRef: RefObject<HTMLDivElement | null>
  kind: Kind
  caret: number
  targetBoundingBox: DOMRect | null
  pressed: boolean
  zone: string | null
}

const CursorCtx = createContext<CursorState | null>(null)

function useCursorState() {
  const ctx = useContext(CursorCtx)
  if (!ctx) throw new Error('Cursor must render inside Stage')
  return ctx
}

export function Stage({
  children,
  className = 'cursor-stage relative',
}: {
  children: ReactNode
  className?: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [kind, setKind] = useState<Kind>('default')
  const [caret, setCaret] = useState(18)
  const [targetBoundingBox, setTarget] = useState<DOMRect | null>(null)
  const [pressed, setPressed] = useState(false)
  const [zone, setZone] = useState<string | null>(null)

  return (
    <CursorCtx.Provider
      value={{ stageRef, kind, caret, targetBoundingBox, pressed, zone }}
    >
      <div
        ref={stageRef}
        className={className}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => {
          setPressed(false)
          setKind('default')
          setTarget(null)
          setZone(null)
        }}
        onPointerMove={(e) => {
          const el = e.target as HTMLElement
          const zoneEl = el.closest('[data-cursor-zone]') as HTMLElement | null
          setZone(zoneEl?.dataset.cursorZone ?? null)
          const mag = el.closest('[data-magnetic]') as HTMLElement | null
          if (mag) {
            setKind('magnetic')
            setTarget(mag.getBoundingClientRect())
            return
          }
          const text = el.closest(
            '[data-cursor-text], h1, h2, h3, h4, h5, h6, p, span, a, li, blockquote, label, strong, em, small, button',
          ) as HTMLElement | null
          if (text && text.textContent?.trim()) {
            const lh = parseFloat(getComputedStyle(text).lineHeight)
            setCaret(Number.isFinite(lh) ? lh : 18)
            setKind('text')
            setTarget(text.getBoundingClientRect())
            return
          }
          setKind('default')
          setTarget(null)
        }}
      >
        {children}
      </div>
    </CursorCtx.Provider>
  )
}

export function Cursor({
  follow = false,
  fixed = false,
  offset = { x: 0, y: 0 },
  spring: springCfg,
  magnetic,
  textSize,
  variants = {},
  style,
  className,
  children,
}: {
  follow?: boolean
  fixed?: boolean
  offset?: { x: number; y: number }
  spring?: { stiffness?: number; damping?: number }
  magnetic?: boolean | { morph?: boolean; snap?: number }
  textSize?: number
  variants?: Variants
  style?: CSSProperties
  className?: string
  children?: ReactNode
}) {
  const { stageRef, kind, caret, targetBoundingBox, pressed } = useCursorState()
  const pointer = usePointerPosition()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const baseW = Number(style?.width ?? 24)
  const baseH = Number(style?.height ?? 24)
  const rawW = useMotionValue(baseW)
  const rawH = useMotionValue(baseH)
  const w = useSpring(rawW, { stiffness: 320, damping: 28 })
  const h = useSpring(rawH, { stiffness: 320, damping: 28 })
  const opts =
    springCfg ??
    (follow ? { stiffness: 140, damping: 18 } : { stiffness: 900, damping: 55 })
  const x = useSpring(rawX, opts)
  const y = useSpring(rawY, opts)
  const snap = typeof magnetic === 'object' ? (magnetic.snap ?? 1) : 1
  const morph =
    typeof magnetic === 'object' ? magnetic.morph !== false : Boolean(magnetic)
  const magneticOn = Boolean(magnetic)

  useEffect(() => {
    const sync = () => {
      const stage = stageRef.current
      if (!stage) return
      const sr = stage.getBoundingClientRect()
      const baseLeft = fixed ? 0 : sr.left
      const baseTop = fixed ? 0 : sr.top
      const px = pointer.x.get() - baseLeft + offset.x
      const py = pointer.y.get() - baseTop + offset.y

      if (magneticOn && kind === 'magnetic' && targetBoundingBox) {
        const tx =
          targetBoundingBox.left + targetBoundingBox.width / 2 - baseLeft
        const ty =
          targetBoundingBox.top + targetBoundingBox.height / 2 - baseTop
        rawX.set(px + (tx - px) * snap)
        rawY.set(py + (ty - py) * snap)
        if (morph) {
          rawW.set(targetBoundingBox.width)
          rawH.set(targetBoundingBox.height)
        } else {
          rawW.set(baseW)
          rawH.set(baseH)
        }
        return
      }
      if (kind === 'text') {
        rawX.set(px)
        rawY.set(py)
        if (textSize) {
          rawW.set(textSize)
          rawH.set(textSize)
        } else {
          rawW.set(2)
          rawH.set(caret)
        }
        return
      }
      rawX.set(pointer.x.get() ? px : (fixed ? window.innerWidth : sr.width) / 2)
      rawY.set(
        pointer.y.get() ? py : (fixed ? window.innerHeight : sr.height) / 2,
      )
      rawW.set(baseW)
      rawH.set(baseH)
    }

    const stage = stageRef.current
    if (stage) {
      if (pointer.x.get() === 0 && pointer.y.get() === 0) {
        const sr = stage.getBoundingClientRect()
        rawX.set((fixed ? window.innerWidth : sr.width) / 2)
        rawY.set((fixed ? window.innerHeight : sr.height) / 2)
      } else {
        sync()
      }
    }

    const ux = pointer.x.on('change', sync)
    const uy = pointer.y.on('change', sync)
    return () => {
      ux()
      uy()
    }
  }, [
    baseH,
    baseW,
    caret,
    fixed,
    kind,
    magneticOn,
    morph,
    offset.x,
    offset.y,
    pointer.x,
    pointer.y,
    rawX,
    rawY,
    snap,
    stageRef,
    targetBoundingBox,
    textSize,
    rawW,
    rawH,
  ])

  const variantKey =
    pressed && variants.pressed
      ? 'pressed'
      : magneticOn && kind === 'magnetic' && variants.magnetic
        ? 'magnetic'
        : kind === 'text' && variants.text
          ? 'text'
          : 'default'

  const { width: _ignoredW, height: _ignoredH, ...restStyle } = style ?? {}

  return (
    <motion.div
      className={className}
      data-cursor=""
      initial={false}
      animate={variantKey}
      variants={variants}
      style={{
        ...restStyle,
        position: fixed ? 'fixed' : 'absolute',
        top: 0,
        left: 0,
        x,
        y,
        width: w,
        height: h,
        translateX: '-50%',
        translateY: '-50%',
        pointerEvents: 'none',
        zIndex: 100,
      }}
    >
      {children}
    </motion.div>
  )
}

export function CursorAdaptiveCaret() {
  return (
    <Stage>
      <Cursor
        className="rounded-full"
        style={{ backgroundColor: '#0b1012', width: 16, height: 16 }}
        variants={{ text: { backgroundColor: '#1e75f7' } }}
      />
      <h2 className="h1" data-cursor-text="">
        Motion+ Cursor
      </h2>
      <p className="big lead" data-cursor-text="">
        Hover over this selectable text and the cursor automatically adjusts its
        caret size to match.
      </p>
      <p className="big" data-cursor-text="">
        Even if the text is really small.
      </p>
    </Stage>
  )
}

export default CursorAdaptiveCaret
