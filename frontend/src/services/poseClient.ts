import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { buildWebSocketUrl } from './apiClient'

export interface BrowserPoseConnection {
  close: () => void
}

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
const MODEL_CDN =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'
const SEND_INTERVAL_MS = 80 // ~12 fps — smooth rep counting with minimal bandwidth

let cachedLandmarkerPromise: Promise<PoseLandmarker> | null = null

function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN)
      return PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_CDN,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      })
    })().catch((err) => {
      cachedLandmarkerPromise = null
      throw err
    })
  }
  return cachedLandmarkerPromise
}

function drawLandmarks(
  canvas: HTMLCanvasElement | null,
  video: HTMLVideoElement,
  landmarks: Array<{ x: number; y: number; visibility?: number }> | null,
): void {
  if (!canvas) return
  const width = video.videoWidth || canvas.clientWidth
  const height = video.videoHeight || canvas.clientHeight
  if (!width || !height) return
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  if (!landmarks) return

  ctx.fillStyle = '#7FA68A'
  for (const lm of landmarks) {
    if ((lm.visibility ?? 1) > 0.5) {
      ctx.beginPath()
      ctx.arc(lm.x * width, lm.y * height, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000
}

/**
 * Runs MediaPipe Pose locally in the browser, draws skeleton dots on the canvas,
 * and streams compact 33-point landmark frames to `/workouts/{id}/landmarks`.
 */
export async function connectBrowserPose(
  workoutId: string,
  videoEl: HTMLVideoElement,
  canvasEl: HTMLCanvasElement | null,
  onStateChange?: (state: 'live' | 'failed') => void,
): Promise<BrowserPoseConnection> {
  const landmarker = await getPoseLandmarker()
  const socket = new WebSocket(buildWebSocketUrl(`/workouts/${workoutId}/landmarks`))

  let closed = false
  let rafId = 0
  let lastSentAt = 0
  let lastTimestampMs = -1

  const loop = () => {
    if (closed) return
    const now = performance.now()
    if (
      videoEl.readyState >= 2 &&
      videoEl.videoWidth > 0 &&
      now - lastSentAt >= SEND_INTERVAL_MS
    ) {
      lastSentAt = now
      const ts = Math.max(Math.round(now), lastTimestampMs + 1)
      lastTimestampMs = ts

      try {
        const result = landmarker.detectForVideo(videoEl, ts)
        const pose = result.landmarks?.[0] ?? null
        drawLandmarks(canvasEl, videoEl, pose)

        if (socket.readyState === WebSocket.OPEN) {
          if (pose && pose.length === 33) {
            socket.send(
              JSON.stringify({
                landmarks: pose.map((p) => ({
                  x: round4(p.x),
                  y: round4(p.y),
                  visibility: round4(p.visibility ?? 1),
                })),
              }),
            )
          } else {
            socket.send(JSON.stringify({ landmarks: null }))
          }
        }
      } catch (err) {
        console.error('[BrowserPose] Detection error:', err)
      }
    }
    rafId = requestAnimationFrame(loop)
  }

  await new Promise<void>((resolve, reject) => {
    const onOpen = () => {
      cleanup()
      resolve()
    }
    const onError = () => {
      cleanup()
      reject(new Error('Landmark WebSocket failed to connect'))
    }
    const cleanup = () => {
      socket.removeEventListener('open', onOpen)
      socket.removeEventListener('error', onError)
    }
    socket.addEventListener('open', onOpen)
    socket.addEventListener('error', onError)
  })

  socket.onclose = () => {
    if (!closed) {
      closed = true
      cancelAnimationFrame(rafId)
      onStateChange?.('failed')
    }
  }

  onStateChange?.('live')
  rafId = requestAnimationFrame(loop)

  return {
    close: () => {
      closed = true
      cancelAnimationFrame(rafId)
      const ctx = canvasEl?.getContext('2d')
      if (ctx && canvasEl) {
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height)
      }
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close()
      }
    },
  }
}
