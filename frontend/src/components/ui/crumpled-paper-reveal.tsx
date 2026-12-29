import * as THREE from 'three'

/* ------------------------------------------------------------------ */
/* Exact Three.js Paper Crumple & Throw Engine                         */
/* Adapted from @kedhareswer/crumpled-paper-reveal                     */
/* ------------------------------------------------------------------ */

export const SLIDE_PAPER_COLORS = [
  '#EEF1DA',
  '#E5E9CD',
  '#DCE3BF',
  '#E8ECD1',
  '#DFE6C4',
  '#ECE9D5',
  '#E3E8C9',
] as const

export interface CrumpleSlideSpec {
  paper: string
  number?: string | number
  badge?: string
  subtitle?: string
  title?: string
  paragraphs?: string[]
  image?: string
}

const SEG_X = 96
const SEG_Y = 64
const C0 = 0.55

function mulberry(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let grainTile: HTMLCanvasElement | null = null
function grain() {
  if (grainTile) return grainTile
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const img = g.createImageData(256, 256)
  const r = mulberry(11)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 90
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  grainTile = c
  return c
}

function paperBase(
  ctx: CanvasRenderingContext2D,
  color: string,
  cw: number,
  ch: number,
  seed: number,
) {
  const r = mulberry(seed)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, cw, ch)

  const blot = document.createElement('canvas')
  blot.width = 18
  blot.height = 14
  const b = blot.getContext('2d')!
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 18; x++) {
      const v = Math.round(115 + r() * 55)
      b.fillStyle = `rgb(${v},${v},${v - 14})`
      b.fillRect(x, y, 1, 1)
    }
  }
  ctx.save()
  ctx.globalAlpha = 0.06
  ctx.globalCompositeOperation = 'multiply'
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(blot, 0, 0, cw, ch)
  ctx.restore()

  ctx.save()
  ctx.globalAlpha = 0.08
  ctx.globalCompositeOperation = 'overlay'
  ctx.fillStyle = ctx.createPattern(grain(), 'repeat')!
  ctx.fillRect(0, 0, cw, ch)
  ctx.restore()

  ctx.save()
  ctx.lineCap = 'round'
  for (let i = 0; i < 360; i++) {
    const x = r() * cw
    const y = r() * ch
    const a = r() * Math.PI * 2
    const l = 6 + r() * 24
    ctx.strokeStyle =
      r() < 0.5
        ? `rgba(110,115,85,${0.05 + r() * 0.06})`
        : `rgba(255,255,255,${0.12 + r() * 0.12})`
    ctx.lineWidth = 0.6 + r() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + Math.cos(a + 0.6) * l * 0.5,
      y + Math.sin(a + 0.6) * l * 0.5,
      x + Math.cos(a) * l,
      y + Math.sin(a) * l,
    )
    ctx.stroke()
  }
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = 'rgba(11, 11, 12, 0.055)'
  ctx.lineWidth = 1
  for (let gx = 0; gx < cw; gx += cw * 0.25) {
    ctx.beginPath()
    ctx.moveTo(gx, 0)
    ctx.lineTo(gx, ch)
    ctx.stroke()
  }
  ctx.restore()
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line)
      line = w
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function paintSlideFromDOM(
  canvas: HTMLCanvasElement,
  cardEl: HTMLElement | undefined,
  s: CrumpleSlideSpec,
  seed: number,
  img: HTMLImageElement | null,
  vw: number,
  vh: number,
) {
  const cw = Math.max(320, Math.round(vw))
  const ch = Math.max(320, Math.round(vh))
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, cw, ch)
  paperBase(ctx, s.paper, cw, ch, seed)

  const cardRect = cardEl?.getBoundingClientRect()
  const ox = cardRect ? cardRect.left : 0
  const oy = cardRect ? cardRect.top : 0

  const frameEl = cardEl?.querySelector<HTMLElement>('.hfr-img-frame')
  const noEl = cardEl?.querySelector<HTMLElement>('.industry-no')
  const badgeEl = cardEl?.querySelector<HTMLElement>('.hfr-badge')
  const subEl = cardEl?.querySelector<HTMLElement>('.hfr-subtitle')
  const titleEl = cardEl?.querySelector<HTMLElement>('.industry-title')
  const paraEls = Array.from(
    cardEl?.querySelectorAll<HTMLElement>('.industry-content') ?? [],
  )
  const ctaEl = cardEl?.querySelector<HTMLElement>('.hfr-cta')

  if (frameEl) {
    const fr = frameEl.getBoundingClientRect()
    const ix = fr.left - ox
    const iy = fr.top - oy
    const iw = fr.width
    const ih = fr.height
    const rad = parseFloat(getComputedStyle(frameEl).borderRadius) || 24

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(ix, iy, iw, ih, rad)
    ctx.clip()
    if (img && img.naturalWidth) {
      const sc = Math.max(iw / img.naturalWidth, ih / img.naturalHeight)
      const dw = img.naturalWidth * sc
      const dh = img.naturalHeight * sc
      ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh)
    } else {
      ctx.fillStyle = '#E4E9CB'
      ctx.fillRect(ix, iy, iw, ih)
    }
    ctx.restore()

    ctx.strokeStyle = 'rgba(11,11,12,0.12)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(ix, iy, iw, ih, rad)
    ctx.stroke()
  }

  if (noEl && s.number) {
    const nr = noEl.getBoundingClientRect()
    const cs = getComputedStyle(noEl)
    ctx.save()
    ctx.fillStyle = cs.color || '#C45B3B'
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`
    ctx.textBaseline = 'top'
    ctx.fillText(String(s.number), nr.left - ox, nr.top - oy)
    ctx.restore()
  }

  if (badgeEl && s.badge) {
    const br = badgeEl.getBoundingClientRect()
    const cs = getComputedStyle(badgeEl)
    const bx = br.left - ox
    const by = br.top - oy
    ctx.save()
    ctx.fillStyle = '#F6F8EB'
    ctx.beginPath()
    ctx.roundRect(bx, by, br.width, br.height, br.height / 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(11,11,12,0.16)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = cs.color || '#0B0B0C'
    ctx.font = `700 ${cs.fontSize} ${cs.fontFamily}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(
      s.badge.toUpperCase(),
      bx + br.width / 2,
      by + br.height / 2 + 1,
    )
    ctx.restore()
  }

  if (subEl && s.subtitle) {
    const sr = subEl.getBoundingClientRect()
    const cs = getComputedStyle(subEl)
    ctx.save()
    ctx.fillStyle = cs.color || 'rgba(11,11,12,0.65)'
    ctx.font = `700 ${cs.fontSize} ${cs.fontFamily}`
    ctx.textBaseline = 'top'
    ctx.fillText(s.subtitle.toUpperCase(), sr.left - ox, sr.top - oy)
    ctx.restore()
  }

  if (titleEl && s.title) {
    const tr = titleEl.getBoundingClientRect()
    const cs = getComputedStyle(titleEl)
    const fs = parseFloat(cs.fontSize) || 48
    const lh = parseFloat(cs.lineHeight) || fs * 1.04
    ctx.save()
    ctx.fillStyle = cs.color || '#0B0B0C'
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`
    ctx.textBaseline = 'top'
    let y = tr.top - oy
    for (const line of wrapLines(ctx, s.title.toUpperCase(), tr.width + 4)) {
      ctx.fillText(line, tr.left - ox, y)
      y += lh
    }
    ctx.restore()
  }

  paraEls.forEach((pEl, idx) => {
    const text = s.paragraphs?.[idx]
    if (!text) return
    const pr = pEl.getBoundingClientRect()
    const cs = getComputedStyle(pEl)
    const fs = parseFloat(cs.fontSize) || 18
    const lh = parseFloat(cs.lineHeight) || fs * 1.6
    ctx.save()
    ctx.fillStyle = cs.color || 'rgba(11,11,12,0.8)'
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`
    ctx.textBaseline = 'top'
    let y = pr.top - oy
    for (const line of wrapLines(ctx, text, pr.width + 4)) {
      ctx.fillText(line, pr.left - ox, y)
      y += lh
    }
    ctx.restore()
  })

  if (ctaEl) {
    const cr = ctaEl.getBoundingClientRect()
    const cs = getComputedStyle(ctaEl)
    const cx = cr.left - ox
    const cy = cr.top - oy
    ctx.save()
    ctx.fillStyle = '#0B0B0C'
    ctx.beginPath()
    ctx.roundRect(cx, cy, cr.width, cr.height, cr.height / 2)
    ctx.fill()
    ctx.fillStyle = '#EEF1DA'
    ctx.font = `800 ${cs.fontSize} ${cs.fontFamily}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(
      (ctaEl.textContent || 'TRAIN IN STUDIO').trim().toUpperCase(),
      cx + cr.width / 2,
      cy + cr.height / 2 + 1,
    )
    ctx.restore()
  }
}

function crumpleGeometry(seed: number, aspect: number) {
  const g = new THREE.PlaneGeometry(aspect, 1, SEG_X, SEG_Y)
  const pos = g.attributes.position
  const n = pos.count
  const r = mulberry(seed)
  const hx = aspect / 2
  const hy = 0.5
  const halfDiag = Math.hypot(hx, hy)

  const folds = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2
    return {
      nx: Math.cos(a),
      ny: Math.sin(a),
      c: (r() - 0.5) * 0.9,
      amp: (r() * 2 - 1) * (0.4 + r() * 0.6),
    }
  })

  const ridges = Array.from({ length: 170 }, () => {
    const a = r() * Math.PI * 2
    return {
      px: (r() - 0.5) * aspect * 1.1,
      py: (r() - 0.5) * 1.1,
      nx: Math.cos(a),
      ny: Math.sin(a),
      w: 0.024 + r() * 0.04,
      len: 0.06 + r() * 0.28,
      amp: r() * 2 - 1,
    }
  })

  const planes = (count: number, spread: number) =>
    Array.from({ length: count }, () => {
      const z = r() * 2 - 1
      const a = r() * Math.PI * 2
      const s = Math.sqrt(1 - z * z)
      return {
        x: s * Math.cos(a),
        y: s * Math.sin(a),
        z,
        c: (r() - 0.5) * spread,
        amp: r() * 2 - 1,
      }
    })
  const facetSets = [planes(10, 1.2), planes(60, 1.6), planes(170, 1.9)]

  const dir = new Float32Array(n * 2)
  const qBall = new Float32Array(n * 2)
  const layer = new Float32Array(n)
  const fold = new Float32Array(n)
  const crink = new Float32Array(n)
  const ball = new Float32Array(n)
  const ballSets = facetSets.map(() => new Float32Array(n))
  const delay = new Float32Array(n)
  const jit = new Float32Array(n * 2)

  for (let i = 0; i < n; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const L = Math.hypot(x, y)
    dir[i * 2] = L > 1e-6 ? x / L : 1
    dir[i * 2 + 1] = L > 1e-6 ? y / L : 0

    const a = x / hx
    const b = y / hy
    let rd = 0
    let phi = 0
    if (a * a > b * b) {
      rd = a
      phi = (Math.PI / 4) * (b / a)
    } else if (b !== 0) {
      rd = b
      phi = Math.PI / 2 - (Math.PI / 4) * (a / b)
    }
    qBall[i * 2] = rd * Math.cos(phi)
    qBall[i * 2 + 1] = rd * Math.sin(phi)
    delay[i] = Math.abs(rd)

    let f = 0
    for (const k of folds) f += k.amp * Math.abs(x * k.nx + y * k.ny - k.c)
    fold[i] = f

    let c = 0
    for (const k of ridges) {
      const d = (x - k.px) * k.nx + (y - k.py) * k.ny
      const al = (x - k.px) * -k.ny + (y - k.py) * k.nx
      const win = 1 - (al / k.len) ** 2
      if (win > 0) c += k.amp * Math.max(0, 1 - Math.abs(d) / k.w) * win
    }
    crink[i] = c
  }

  const tri = (v: number) =>
    1 - 4 * Math.abs(((((v + 0.25) % 1) + 1) % 1) - 0.5)
  const saw = (v: number) => {
    const f = ((v % 1) + 1) % 1
    return f < 0.8 ? -1 + (f / 0.8) * 2 : 1 - ((f - 0.8) / 0.2) * 2
  }
  const pleats = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2
    const lam = 0.045 + r() * 0.16
    const turn = (r() - 0.5) * 1.0
    return {
      mx: Math.cos(a),
      my: Math.sin(a),
      nx: Math.cos(a + turn),
      ny: Math.sin(a + turn),
      lam,
      amp: lam * (0.04 + r() * 0.05),
      ph: r(),
    }
  })

  const surf = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const qx0 = qBall[i * 2]
    const qy0 = qBall[i * 2 + 1]
    surf[i * 2] = qx0
    surf[i * 2 + 1] = qy0
    let wx = 0
    let wy = 0
    let h = 0
    for (const k of pleats) {
      const v = (qx0 * k.mx + qy0 * k.my) / k.lam + k.ph
      const t = saw(v)
      wx += k.amp * k.nx * t
      wy += k.amp * k.ny * t
      h += (k.amp / k.lam) * tri(v + 0.25)
    }
    qBall[i * 2] = qx0 + wx
    qBall[i * 2 + 1] = qy0 + wy
    layer[i] = h
  }

  for (let i = 0; i < n; i++) {
    const qx = surf[i * 2]
    const qy = surf[i * 2 + 1]
    const qd = Math.hypot(qx, qy)
    const th = qd * 0.95 * Math.PI
    const sx = qd > 1e-6 ? (Math.sin(th) * qx) / qd : 0
    const sy = qd > 1e-6 ? (Math.sin(th) * qy) / qd : 0
    const sz = Math.cos(th)
    facetSets.forEach((set, j) => {
      let hb = 0
      for (const k of set)
        hb += k.amp * Math.abs(sx * k.x + sy * k.y + sz * k.z - k.c)
      ballSets[j][i] = hb
    })
  }
  for (let i = 0; i < n * 2; i++) qBall[i] *= halfDiag

  const norm = (arr: Float32Array) => {
    let mean = 0
    for (let i = 0; i < n; i++) mean += arr[i]
    mean /= n
    let max = 1e-6
    for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(arr[i] - mean))
    for (let i = 0; i < n; i++) arr[i] = (arr[i] - mean) / max
  }
  norm(fold)
  norm(crink)
  norm(layer)
  ballSets.forEach(norm)
  for (let i = 0; i < n; i++)
    ball[i] =
      ballSets[0][i] * 0.8 + ballSets[1][i] * 0.45 + ballSets[2][i] * 0.2

  const crease = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    crease[i] = fold[i] * 0.65 + crink[i] * 0.45
    delay[i] = Math.min(
      1,
      Math.max(
        0,
        delay[i] * 0.78 +
          (0.5 + layer[i] * 0.5) * 0.1 +
          (0.5 - crease[i] * 0.5) * 0.12,
      ),
    )
    jit[i * 2] = dir[i * 2 + 1] * crink[i] + dir[i * 2] * fold[i] * 0.4
    jit[i * 2 + 1] = -dir[i * 2] * crink[i] + dir[i * 2 + 1] * fold[i] * 0.4
  }

  g.setAttribute('aQBall', new THREE.BufferAttribute(qBall, 2))
  g.setAttribute('aLayer', new THREE.BufferAttribute(layer, 1))
  g.setAttribute('aCrease', new THREE.BufferAttribute(crease, 1))
  g.setAttribute('aBall', new THREE.BufferAttribute(ball, 1))
  g.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1))
  g.setAttribute('aJit', new THREE.BufferAttribute(jit, 2))
  return g
}

const SHEET_VERT = /* glsl */ `
uniform float uT;
uniform float uK;
uniform float uRB;
uniform vec2 uSquash;
attribute vec2 aQBall;
attribute float aLayer;
attribute float aCrease;
attribute float aBall;
attribute float aDelay;
attribute vec2 aJit;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBallness;
varying float vCrease;
void main() {
  const float SPREAD = 0.38;
  float p = clamp(uT * (1.0 + SPREAD) - aDelay * SPREAD, 0.0, 1.0);
  float u = 1.0 - (1.0 - p) * (1.0 - p);
  float relax = smoothstep(0.72, 1.0, uT);
  float c = mix(mix(${C0.toFixed(3)}, 0.9, smoothstep(0.04, 0.8, p)), 1.0, relax);
  float k = uK * pow(1.0 - u, 2.2);
  vec2 q = mix(aQBall, position.xy, u);
  float L = length(q) * c;
  vec2 dir = q / max(length(q), 1e-6);
  float th = min(L * k, 3.1);
  vec3 P = k > 1e-4 ? vec3(dir * sin(th) / k, (cos(th) - 1.0) / k) : vec3(dir * L, -0.5 * L * L * k);
  vec3 N = vec3(dir * sin(th), cos(th));
  float ballness = pow(1.0 - u, 1.5);
  float aw = mix(0.22 * uRB, 0.065, smoothstep(0.0, 0.45, p));
  aw = mix(aw, 0.0055, relax);
  P += N * (aBall * 0.36 * uRB * ballness + aLayer * 0.09 * uRB * ballness + aCrease * aw);
  P.xy += aJit * 0.022 * (1.0 - relax) * (1.0 - ballness * 0.7);
  P.z += uRB * (1.0 - u);
  P.xy *= mix(uSquash, vec2(1.0), u);
  vBallness = ballness;
  vCrease = mix(aCrease, aBall, ballness);
  vUv = uv;
  vec4 w = modelMatrix * vec4(P, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

const SHEET_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uBack;
uniform float uAlpha;
uniform float uGloss;
uniform vec3 uCam;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBallness;
varying float vCrease;
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 V = normalize(uCam - vWorld);
  if (dot(n, V) < 0.0) n = -n;
  vec3 tex = texture2D(uMap, vUv).rgb;
  vec3 base = gl_FrontFacing ? tex : mix(uBack, tex, 0.16);
  vec3 L = normalize(vec3(-0.38, 0.5, 0.78));
  float ndl = dot(n, L);
  float diff = clamp((ndl + 0.18) / 1.18, 0.0, 1.0);
  float hemi = 0.5 + 0.5 * n.y;
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(n, H), 0.0), 48.0) * uGloss;
  float ao = mix(1.0, 0.84 + 0.16 * smoothstep(-0.8, 0.5, vCrease), vBallness);
  float rim = mix(1.0, 0.9 + 0.1 * clamp(dot(n, V), 0.0, 1.0), vBallness);
  vec3 lit = base * (0.56 + 0.5 * diff + 0.04 * hemi) * ao * rim + spec;
  vec3 col = mix(tex, lit, smoothstep(0.0, 0.18, vBallness + abs(vCrease) * 0.25));
  gl_FragColor = vec4(col, uAlpha);
}
`

export interface PaperBallThrowEngine {
  setProgress: (floatIndex: number) => void
  resize: (
    w: number,
    h: number,
    cardElements?: HTMLElement[],
    hoopEl?: HTMLElement | null,
    binEl?: HTMLElement | null,
  ) => void
  dispose: () => void
}

export function createPaperBallThrowEngine(
  host: HTMLDivElement,
  slides: CrumpleSlideSpec[],
  cardElements: HTMLElement[],
  initialHoopEl?: HTMLElement | null,
  initialBinEl?: HTMLElement | null,
): PaperBallThrowEngine | null {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
    })
  } catch {
    return null
  }

  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)
  const el = renderer.domElement
  el.style.position = 'absolute'
  el.style.inset = '0'
  el.style.width = '100%'
  el.style.height = '100%'
  el.style.pointerEvents = 'none'
  host.appendChild(el)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 10, 20000)
  const aniso = renderer.capabilities.getMaxAnisotropy()

  let W = host.clientWidth || 1280
  let H = host.clientHeight || 800
  let currentAspect = W / H
  let currentRBall =
    (Math.hypot(currentAspect / 2, 0.5) * C0) / (0.95 * Math.PI)

  const canvases = slides.map(() => document.createElement('canvas'))
  let loadedImgs: (HTMLImageElement | null)[] = slides.map(() => null)
  let currentCards = cardElements
  let currentHoopEl: HTMLElement | null = initialHoopEl ?? null
  let currentBinEl: HTMLElement | null = initialBinEl ?? null

  // Cached exact hoop & dustbin coordinates in Three.js centered screen space
  let targetCoords = {
    hoopX: -W / 2 + 64,
    hoopY: -H / 2 + 195,
    binX: -W / 2 + 68,
    binY: -H / 2 + 64,
  }

  const updateTargets = () => {
    const hr = host.getBoundingClientRect()
    if (hr.width < 2 || hr.height < 2) return
    if (currentHoopEl) {
      const r = currentHoopEl.getBoundingClientRect()
      targetCoords.hoopX = r.left + r.width * 0.5 - hr.left - W / 2
      targetCoords.hoopY = H / 2 - (r.top + r.height * 0.66 - hr.top)
    }
    if (currentBinEl) {
      const r = currentBinEl.getBoundingClientRect()
      targetCoords.binX = r.left + r.width * 0.5 - hr.left - W / 2
      targetCoords.binY = H / 2 - (r.top + r.height * 0.52 - hr.top)
    }
  }

  const items = slides.map((s, i) => {
    const seed = 1013 + i * 7919
    const r = mulberry(seed + 5)
    const tex = new THREE.CanvasTexture(canvases[i])
    tex.colorSpace = THREE.NoColorSpace
    tex.anisotropy = aniso
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter

    const uniforms = {
      uT: { value: 1 },
      uK: { value: 1 / currentRBall },
      uRB: { value: currentRBall },
      uSquash: {
        value: new THREE.Vector2(0.96 + r() * 0.08, 1.04 + r() * 0.12),
      },
      uMap: { value: tex as THREE.Texture },
      uBack: { value: new THREE.Color(s.paper) },
      uAlpha: { value: 1 },
      uGloss: { value: 0.06 },
      uCam: { value: new THREE.Vector3() },
    }

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: SHEET_VERT,
      fragmentShader: SHEET_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
    })

    const mesh = new THREE.Mesh(crumpleGeometry(seed, currentAspect), mat)
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)

    const state = {
      t: 1,
      throwP: 0,
      alpha: 1,
      active: false,
    }
    const rest = {
      rx: (r() - 0.5) * 1.4,
      ry: (r() - 0.5) * 1.4,
      rz: (r() - 0.5) * Math.PI * 2.2,
    }
    return { seed, mesh, mat, uniforms, tex, state, rest }
  })

  let disposed = false
  let raf = 0
  let targetFloat = 0
  let currentFloat = 0
  const lastIndexCount = Math.max(0, slides.length - 1)

  const repaintAll = () => {
    if (disposed) return
    slides.forEach((s, i) => {
      paintSlideFromDOM(
        canvases[i],
        currentCards[i],
        s,
        1013 + i * 7919,
        loadedImgs[i],
        W,
        H,
      )
      items[i].tex.needsUpdate = true
    })
  }

  const imgPromises = slides.map((s) => {
    if (!s.image) return Promise.resolve(null)
    return new Promise<HTMLImageElement | null>((res) => {
      const img = new Image()
      if (!s.image!.startsWith('data:')) img.crossOrigin = 'anonymous'
      img.onload = () => res(img)
      img.onerror = () => res(null)
      img.src = s.image!
    })
  })

  Promise.all([
    typeof document !== 'undefined' && document.fonts
      ? document.fonts.ready.catch(() => undefined)
      : Promise.resolve(),
    Promise.all(imgPromises),
  ]).then(([, imgs]) => {
    if (disposed) return
    loadedImgs = imgs
    repaintAll()
  })

  const renderFrame = () => {
    raf = requestAnimationFrame(renderFrame)
    currentFloat += (targetFloat - currentFloat) * 0.22
    if (Math.abs(targetFloat - currentFloat) < 0.0005) {
      currentFloat = targetFloat
    }

    const clamped = Math.max(0, Math.min(lastIndexCount, currentFloat))
    const baseIdx = Math.min(Math.max(0, lastIndexCount - 1), Math.floor(clamped))
    const localP = clamped - baseIdx
    const isTransitioning = localP > 0.003 && localP < 0.997

    let anyActive = false
    items.forEach((it, idx) => {
      const { rest, mesh, uniforms } = it
      if (!isTransitioning || idx !== baseIdx) {
        mesh.visible = false
        return
      }

      anyActive = true
      mesh.visible = true

      // Continuous scroll-scrubbed crumple (0..0.58) -> throw to left dustbin (0.52..0.96) -> drop fade (0.88..1.0)
      const e = Math.max(0, Math.min(1, 1 - localP / 0.58))
      const th = Math.max(0, Math.min(1, (localP - 0.52) / 0.44))
      const alpha =
        localP > 0.88 ? Math.max(0, 1 - (localP - 0.88) / 0.12) : 1

      const ballPx = Math.min(110, Math.max(76, Math.min(W, H) * 0.11))
      const ballScale = ballPx / (2 * currentRBall * 1.12)
      // Shrink cleanly to ~32px so it passes easily through the ~68px hoop rim & 96px wastebasket
      const hoopBallScale = Math.min(34, Math.max(24, Math.min(W, H) * 0.036)) / (2 * currentRBall * 1.12)
      const grow = Math.min(1, Math.max(0, (e - 0.08) / 0.72))
      const smoothGrow = grow * grow * (3 - 2 * grow)
      const baseScale = ballScale + (H - ballScale) * smoothGrow
      const scale = baseScale + (hoopBallScale - baseScale) * Math.min(1, th * 1.25)

      const { hoopX, hoopY, binX, binY } = targetCoords
      let arcX = 0
      let arcY = 0

      // Shot style per slide (swish, backboard bank, rim rattle, sky-hook, etc.)
      const shotType = idx % 6
      if (th <= 0.65) {
        const u = th / 0.65
        const smoothU = u * u * (3 - 2 * u)
        // Slight shot-specific target offset around hoop/backboard before dropping in
        const bankOffsetX =
          shotType === 1 ? -16 * Math.sin(u * Math.PI) :
          shotType === 2 ? 12 * Math.sin(u * Math.PI) :
          shotType === 4 ? -10 * Math.sin(u * 2 * Math.PI) * (1 - u) :
          shotType === 5 ? 26 * Math.sin(u * Math.PI) : 0
        const loft =
          shotType === 3 ? H * 0.36 :
          shotType === 1 ? H * 0.28 :
          shotType === 5 ? H * 0.20 : H * 0.26

        const entryY = shotType === 1 ? hoopY + 24 : hoopY + 8
        arcX = smoothU * hoopX + bankOffsetX
        arcY = smoothU * entryY + Math.sin(u * Math.PI) * loft
      } else {
        // Phase 2: passes through hoop rim & drops straight into wastebasket
        const v = (th - 0.65) / 0.35
        const easeIn = v * v
        const rimWobble =
          shotType === 2
            ? Math.sin(v * Math.PI * 2) * 7 * (1 - v)
            : shotType === 4
              ? Math.cos(v * Math.PI * 2) * 6 * (1 - v)
              : 0
        const entryY = shotType === 1 ? hoopY + 24 : hoopY + 8
        arcX = hoopX + (binX - hoopX) * easeIn + rimWobble
        arcY = entryY + (binY - entryY) * easeIn
      }

      const arcZ = -th * 24

      mesh.position.set(arcX, arcY, arcZ)
      mesh.scale.setScalar(scale)
      mesh.rotation.set(
        rest.rx * (1 - e) + th * 4.2,
        rest.ry * (1 - e) - th * 3.1,
        rest.rz * (1 - e) - th * 5.2,
      )

      uniforms.uT.value = e
      uniforms.uAlpha.value = alpha
      uniforms.uCam.value.copy(camera.position)
    })

    if (anyActive) {
      renderer.render(scene, camera)
    } else {
      renderer.clear()
    }
  }
  raf = requestAnimationFrame(renderFrame)

  const resize = (
    w: number,
    h: number,
    nextCards?: HTMLElement[],
    nextHoopEl?: HTMLElement | null,
    nextBinEl?: HTMLElement | null,
  ) => {
    if (w < 2 || h < 2) return
    W = w
    H = h
    if (nextCards) currentCards = nextCards
    if (nextHoopEl !== undefined) currentHoopEl = nextHoopEl
    if (nextBinEl !== undefined) currentBinEl = nextBinEl
    const nextAspect = w / h
    if (Math.abs(nextAspect - currentAspect) > 0.01) {
      currentAspect = nextAspect
      currentRBall =
        (Math.hypot(currentAspect / 2, 0.5) * C0) / (0.95 * Math.PI)
      items.forEach((it) => {
        it.mesh.geometry.dispose()
        it.mesh.geometry = crumpleGeometry(it.seed, currentAspect)
        it.uniforms.uK.value = 1 / currentRBall
        it.uniforms.uRB.value = currentRBall
      })
    }
    renderer.setSize(w, h, false)
    camera.aspect = nextAspect
    camera.position.set(0, 0, h / 2 / Math.tan(THREE.MathUtils.degToRad(12)))
    camera.near = 10
    camera.far = camera.position.z * 4
    camera.updateProjectionMatrix()
    updateTargets()
    repaintAll()
  }
  resize(W, H, cardElements, initialHoopEl, initialBinEl)

  return {
    setProgress(floatIndex) {
      targetFloat = Math.max(0, Math.min(lastIndexCount, floatIndex))
    },
    resize,
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      items.forEach((it) => {
        it.mesh.geometry.dispose()
        it.mat.dispose()
        it.tex.dispose()
      })
      renderer.dispose()
      el.remove()
    },
  }
}
