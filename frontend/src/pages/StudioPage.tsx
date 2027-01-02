import {
  Activity,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  Square,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { MOVEMENTS } from '../data/movements'
import { ApiError, apiClient } from '../services/apiClient'
import {
  connectBrowserPose,
  type BrowserPoseConnection,
} from '../services/poseClient'
import type {
  CoachFeedbackEvent,
  ExerciseName,
  SessionResponse,
  WorkoutFormState,
  WorkoutProgress,
  WorkoutSession,
} from '../types/api'

const ACTIVE_WORKOUT_STORAGE_KEY = 'spotter_active_workout_id'

function endWorkoutBeacon(workoutId: string): void {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')
  try {
    void fetch(`${baseUrl}/workouts/${workoutId}/end`, {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
    })
  } catch {
    // Best-effort cleanup during tab close / navigation
  }
}

function formatMetricLabel(key: string): string {
  return key.replace(/_/g, ' ')
}

function formatMetricValue(value: unknown): string {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : value.toFixed(1)
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }
  return String(value ?? '—')
}

export function StudioPage() {
  const { isLight } = useTheme()
  const [searchParams] = useSearchParams()
  const initialExercise = searchParams.get('exercise') as ExerciseName | null
  const initialSetsParam = Number(searchParams.get('sets'))
  const initialRepsParam = Number(searchParams.get('reps'))
  const hasSetsParam =
    Number.isInteger(initialSetsParam) && initialSetsParam > 0 && initialSetsParam <= 50
  const hasRepsParam =
    Number.isInteger(initialRepsParam) && initialRepsParam > 0 && initialRepsParam <= 50

  const [session, setSession] = useState<SessionResponse | null>(() =>
    apiClient.getStoredSession(),
  )

  const [selectedExercise, setSelectedExercise] = useState<ExerciseName>(
    initialExercise ?? 'Squats',
  )
  const [sets, setSets] = useState(hasSetsParam ? initialSetsParam : 3)
  const [repsPerSet, setRepsPerSet] = useState(hasRepsParam ? initialRepsParam : 10)

  const [workout, setWorkout] = useState<WorkoutSession | null>(null)
  const [progress, setProgress] = useState<WorkoutProgress>({
    total_reps: 0,
    completed_sets: 0,
    current_set_reps: 0,
  })
  const [poseDetected, setPoseDetected] = useState(false)
  const [formMetrics, setFormMetrics] = useState<WorkoutFormState>({
    pose_detected: false,
  })
  const [formCue, setFormCue] = useState('Enable camera and press Start to begin')
  const [studioError, setStudioError] = useState<string | null>(null)
  const [lastEndedSummary, setLastEndedSummary] = useState<string | null>(null)
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline' | 'mock'>(
    apiClient.isMockMode ? 'mock' : 'checking',
  )
  const [wsConnected, setWsConnected] = useState(false)
  const [coachText, setCoachText] = useState<string | null>(null)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [webrtcStatus, setWebrtcStatus] = useState<'idle' | 'connecting' | 'live' | 'failed'>('idle')

  const [cameraActive, setCameraActive] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const remoteStreamRef = useRef<MediaStream | null>(null)
  const unsubRef = useRef<(() => void) | null>(null)
  const rtcRef = useRef<BrowserPoseConnection | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioQueueRef = useRef<string[]>([])
  const isPlayingAudioRef = useRef(false)
  const activeWorkoutIdRef = useRef<string | null>(null)
  const startingRef = useRef(false)
  const voiceEnabledRef = useRef(true)
  const [audioStatus, setAudioStatus] = useState<'idle' | 'playing' | 'blocked' | 'no-audio'>('idle')

  useEffect(() => {
    const syncAuth = () => setSession(apiClient.getStoredSession())
    window.addEventListener('spotter:auth-changed', syncAuth)
    return () => window.removeEventListener('spotter:auth-changed', syncAuth)
  }, [])

  // Keep <video> bound to remote annotated WebRTC stream whenever available, else local preview
  useEffect(() => {
    const el = videoRef.current
    if (!cameraActive || !el) return
    const activeStream = remoteStreamRef.current ?? streamRef.current
    if (activeStream && el.srcObject !== activeStream) {
      el.srcObject = activeStream
    }
    if (activeStream) {
      void el.play().catch(() => undefined)
    }
  }, [cameraActive, webrtcStatus, workout])

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled
  }, [voiceEnabled])

  // Live session timer synced to backend workout.started_at
  useEffect(() => {
    if (!workout?.started_at) {
      setElapsedSeconds(0)
      return
    }
    const startMs = Date.parse(workout.started_at)
    const update = () => {
      const diff = Number.isFinite(startMs)
        ? Math.max(0, Math.floor((Date.now() - startMs) / 1000))
        : 0
      setElapsedSeconds(diff)
    }
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [workout?.started_at])

  useEffect(() => {
    if (apiClient.isMockMode) {
      setBackendStatus('mock')
      return
    }
    apiClient
      .checkHealth()
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'))
  }, [])

  // Sync plan params from URL when launched from a library or dashboard Start button
  useEffect(() => {
    if (workout) return
    if (initialExercise) setSelectedExercise(initialExercise)
    if (hasSetsParam) setSets(initialSetsParam)
    if (hasRepsParam) setRepsPerSet(initialRepsParam)
  }, [initialExercise, hasSetsParam, initialSetsParam, hasRepsParam, workout])

  // Auto-end any lingering workout on tab close/refresh or leaving Studio
  useEffect(() => {
    // Clean up any stale workout saved from an earlier crash/reload
    try {
      const staleId = sessionStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY)
      if (staleId && staleId !== activeWorkoutIdRef.current) {
        endWorkoutBeacon(staleId)
        sessionStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
      }
    } catch {
      // Ignore storage errors
    }

    const handlePageHide = () => {
      const id = activeWorkoutIdRef.current
      if (id) {
        activeWorkoutIdRef.current = null
        endWorkoutBeacon(id)
        try {
          sessionStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
        } catch {
          // Ignore storage errors
        }
      }
    }

    window.addEventListener('pagehide', handlePageHide)
    window.addEventListener('beforeunload', handlePageHide)

    return () => {
      window.removeEventListener('pagehide', handlePageHide)
      window.removeEventListener('beforeunload', handlePageHide)
      const id = activeWorkoutIdRef.current
      if (id) {
        activeWorkoutIdRef.current = null
        endWorkoutBeacon(id)
        try {
          sessionStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
        } catch {
          // Ignore storage errors
        }
      }
      unsubRef.current?.()
      rtcRef.current?.close()
      audioRef.current?.pause()
      audioQueueRef.current = []
      isPlayingAudioRef.current = false
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const selectedSpec =
    MOVEMENTS.find((m) => m.name === selectedExercise) ?? MOVEMENTS[0]

  const liveMetricEntries = useMemo(() => {
    return Object.entries(formMetrics).filter(([key]) => key !== 'pose_detected')
  }, [formMetrics])

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(elapsedSeconds / 60)
    const secs = elapsedSeconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }, [elapsedSeconds])

  async function ensureCameraStream(): Promise<MediaStream | null> {
    if (streamRef.current) return streamRef.current
    if (!navigator.mediaDevices?.getUserMedia) {
      setStudioError('Camera API is unavailable in this browser or context.')
      return null
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      setCameraActive(true)
      setStudioError(null)
      return stream
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Permission denied'
      setStudioError(
        `Camera access is required for pose tracking (${msg}). Allow webcam access and try again.`,
      )
      return null
    }
  }

  async function toggleCamera() {
    if (cameraActive) {
      if (workout) {
        setStudioError('End the current workout before disabling the camera.')
        return
      }
      remoteStreamRef.current = null
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
      setCameraActive(false)
      return
    }
    await ensureCameraStream()
  }

  function playNextCoachAudio() {
    if (isPlayingAudioRef.current || !voiceEnabledRef.current) return
    const nextBase64 = audioQueueRef.current.shift()
    if (!nextBase64) {
      setAudioStatus('idle')
      return
    }
    try {
      isPlayingAudioRef.current = true
      setAudioStatus('playing')
      const audio = new Audio(`data:audio/mpeg;base64,${nextBase64}`)
      audioRef.current = audio
      audio.onended = () => {
        isPlayingAudioRef.current = false
        playNextCoachAudio()
      }
      audio.onerror = () => {
        isPlayingAudioRef.current = false
        setAudioStatus('no-audio')
        playNextCoachAudio()
      }
      void audio.play().catch(() => {
        isPlayingAudioRef.current = false
        setAudioStatus('blocked')
      })
    } catch {
      isPlayingAudioRef.current = false
      setAudioStatus('no-audio')
    }
  }

  function handleCoachFeedback(event: CoachFeedbackEvent) {
    setCoachText(event.text)
    if (event.text) setFormCue(event.text)
    if (!voiceEnabledRef.current) return
    if (!event.audio_base64) {
      setAudioStatus('no-audio')
      return
    }
    audioQueueRef.current.push(event.audio_base64)
    playNextCoachAudio()
  }

  async function handleStartWorkout() {
    if (startingRef.current || workout) return
    startingRef.current = true
    setStudioError(null)
    setLastEndedSummary(null)
    setCoachText(null)
    setFormMetrics({ pose_detected: false })

    // Ensure camera is active BEFORE starting a workout session
    const camStream = streamRef.current ?? (await ensureCameraStream())
    if (!camStream) {
      startingRef.current = false
      return
    }

    try {
      const active = await apiClient.startWorkout({
        exercise: selectedExercise,
        sets,
        reps_per_set: repsPerSet,
      })
      activeWorkoutIdRef.current = active.workout_id
      try {
        sessionStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, active.workout_id)
      } catch {
        // Ignore storage errors
      }
      setWorkout(active)
      setProgress(active.progress)
      setPoseDetected(active.form.pose_detected)
      setFormMetrics(active.form)
      setFormCue('Align full body in camera frame')

      unsubRef.current?.()
      setWsConnected(true)
      unsubRef.current = apiClient.subscribeWorkoutEvents(
        active.workout_id,
        (evt) => {
          setProgress(evt.progress)
          setPoseDetected(Boolean(evt.form.pose_detected))
          setFormMetrics(evt.form)
          if (!evt.form.pose_detected) {
            setFormCue('No pose detected — step back so your full body is visible')
          } else {
            setFormCue((prev) =>
              prev.startsWith('No pose') || prev.startsWith('Align full body')
                ? 'Pose locked — tracking live form'
                : prev,
            )
          }
        },
        () => setWsConnected(false),
        handleCoachFeedback,
      )

      if (!apiClient.isMockMode && videoRef.current) {
        setWebrtcStatus('connecting')
        try {
          rtcRef.current?.close()
          rtcRef.current = await connectBrowserPose(
            active.workout_id,
            videoRef.current,
            canvasRef.current,
            (state) => {
              if (state === 'live') {
                setWebrtcStatus('live')
              } else {
                console.error('[Studio] Landmark stream disconnected')
                setWebrtcStatus('failed')
                setStudioError(
                  'Live tracking disconnected. Please end this session and start again.',
                )
              }
            },
          )
        } catch (rtcErr) {
          console.error('[Studio] Live tracking connection failed:', rtcErr)
          setWebrtcStatus('failed')
          setStudioError(
            'Live pose tracking could not connect right now. Your camera preview is still active.',
          )
        }
      }
    } catch (err) {
      console.error('[Studio] Could not start workout:', err)
      setWsConnected(false)
      if (err instanceof ApiError && err.status === 401) {
        setSession(null)
      } else if (err instanceof ApiError && err.status === 409) {
        setStudioError('A previous workout is still wrapping up. Please wait a second and try again.')
      } else {
        setStudioError('Could not start your workout right now. Please try again.')
      }
    } finally {
      startingRef.current = false
    }
  }

  async function handleEndWorkout() {
    if (!workout) return
    unsubRef.current?.()
    unsubRef.current = null
    setWsConnected(false)
    rtcRef.current?.close()
    rtcRef.current = null
    remoteStreamRef.current = null
    setWebrtcStatus('idle')
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
    try {
      await apiClient.endWorkout(workout.workout_id)
      activeWorkoutIdRef.current = null
      try {
        sessionStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
      } catch {
        // Ignore storage errors
      }
      setLastEndedSummary(
        `Session logged: ${progress.total_reps} reps across ${progress.completed_sets} completed set(s) of ${workout.plan.exercise}.`,
      )
      setWorkout(null)
      setPoseDetected(false)
      setFormMetrics({ pose_detected: false })
      setFormCue('Session archived to Training Log')
    } catch (err) {
      console.error('[Studio] Could not end workout:', err)
      setStudioError('Could not save your session end state. Please try again.')
    }
  }

  return (
    <main
      className={`min-h-screen pt-28 pb-20 transition-colors duration-500 ${
        isLight
          ? 'bg-arch-grid-light bg-[#EEF1DA] text-[#0B0B0C]'
          : 'bg-arch-grid-dark bg-studio-glow bg-[#0B0B0C] text-[#F4F1EA]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Back link */}
        <Link
          to="/exercises"
          className={`mb-4 inline-flex items-center gap-2 font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] transition-colors ${
            isLight
              ? 'text-[#0B0B0C]/65 hover:text-[#C45B3B]'
              : 'text-[#9E998E] hover:text-[#C8B69E]'
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Libraries</span>
        </Link>

        {/* Studio Header */}
        <div
          className={`flex flex-wrap items-end justify-between gap-6 border-b pb-8 ${
            isLight
              ? 'border-[rgba(11,11,12,0.14)]'
              : 'border-[rgba(244,241,234,0.12)]'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <span
                className={`text-label-bold ${
                  isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                }`}
              >
                AI Biomechanics Studio
              </span>
              <span
                className={`rounded-full border px-3 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] sm:text-xs ${
                  backendStatus === 'online'
                    ? 'border-[#5E7258]/40 bg-[#DCE4D3] text-[#283B24]'
                    : backendStatus === 'offline'
                      ? 'border-[#C45B3B]/50 bg-[#F3DCD6] text-[#7A2312]'
                      : isLight
                        ? 'border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] text-[#0B0B0C]/70'
                        : 'border-[rgba(244,241,234,0.16)] text-[#9E998E]'
                }`}
              >
                {backendStatus === 'mock'
                  ? 'Demo Mode'
                  : backendStatus === 'online'
                    ? webrtcStatus === 'live'
                      ? 'AI Tracking Live'
                      : webrtcStatus === 'connecting'
                        ? 'Connecting Camera...'
                        : webrtcStatus === 'failed'
                          ? 'Tracking Offline'
                          : 'Ready'
                    : backendStatus === 'offline'
                      ? 'Service Unavailable'
                      : 'Connecting...'}
              </span>
              <button
                type="button"
                onClick={() => setVoiceEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] sm:text-xs ${
                  isLight
                    ? 'border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] text-[#0B0B0C]'
                    : 'border-[rgba(244,241,234,0.16)] bg-[#141416] text-[#F4F1EA]'
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#7FA68A]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#C45B3B]" />
                )}
                <span>{voiceEnabled ? 'Coach Voice On' : 'Coach Muted'}</span>
              </button>
            </div>
            <h1 className="font-block mt-3 text-[clamp(1.65rem,4.4vw,3.6rem)] leading-[0.94]">
              {selectedExercise}
            </h1>
          </div>

          {session && (
            <div
              className={`flex items-center gap-4 rounded-full border px-5 py-3 ${
                isLight
                  ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]'
                  : 'border-[rgba(244,241,234,0.12)] bg-[#141416]'
              }`}
            >
              <UserCheck className="h-4 w-4 text-[#7FA68A]" strokeWidth={2} />
              <span className="font-mono-tabular text-sm font-bold">
                @{session.username}
              </span>
              <span
                className={`text-xs font-bold uppercase tracking-[0.16em] ${
                  isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                }`}
              >
                ID #{session.user_id}
              </span>
            </div>
          )}
        </div>

        {/* Session Sign-in Gate if no active session */}
        {!session ? (
          <section
            className={`mx-auto mt-16 max-w-xl rounded-3xl border p-8 text-center md:p-12 ${
              isLight
                ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]'
                : 'border-[rgba(244,241,234,0.12)] bg-[#141416]'
            }`}
          >
            <p
              className={`text-label-bold ${
                isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
              }`}
            >
              Authentication Required
            </p>
            <h2 className="font-block mt-3 text-2xl md:text-3xl">
              SIGN IN TO TRAIN.
            </h2>
            <p
              className={`font-body-lg mt-4 ${
                isLight ? 'text-[#0B0B0C]/75' : 'text-[#9E998E]'
              }`}
            >
              Sign in with your SPOTTER account to start live camera pose
              tracking, receive voice coaching, and save sets to your training
              history.
            </p>
            <Link
              to="/auth"
              className={`mt-8 inline-flex w-full items-center justify-center rounded-full py-4 text-xs font-extrabold uppercase tracking-[0.22em] transition-colors ${
                isLight
                  ? 'bg-[#0B0B0C] text-[#EEF1DA] hover:bg-[#C45B3B]'
                  : 'bg-[#F4F1EA] text-[#0B0B0C] hover:bg-[#C8B69E]'
              }`}
            >
              Go to Sign In / Register
            </Link>
          </section>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Camera / Visual Pose Viewport */}
            <div className="lg:col-span-8">
              <div className="relative min-h-[290px] w-full overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.14)] bg-[#141416] sm:min-h-0 sm:aspect-[16/10]">
                {cameraActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                    <canvas
                      ref={canvasRef}
                      className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover"
                    />
                  </>
                ) : (
                  <img
                    src={selectedSpec.image}
                    alt={selectedSpec.name}
                    style={{ objectPosition: selectedSpec.focalPoint }}
                    className="editorial-photo h-full w-full object-cover opacity-55"
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/90 via-transparent to-[#0B0B0C]/45" />

                {/* Top HUD Bar */}
                <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 p-5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-2.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0C]/80 px-4 py-2 backdrop-blur-md">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          poseDetected
                            ? 'bg-[#7FA68A] animate-pulse'
                            : workout
                              ? 'bg-[#D99B52] animate-pulse'
                              : 'bg-[#9E998E]'
                        }`}
                      />
                      <span className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#F4F1EA]">
                        {!cameraActive
                          ? 'Camera Off'
                          : !workout
                            ? 'Camera Ready'
                            : poseDetected
                              ? 'Pose Locked'
                              : 'Searching Pose'}
                      </span>
                    </div>

                    {workout && (
                      <>
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0C]/80 px-3.5 py-2 font-mono-tabular text-[11px] font-bold text-[#F4F1EA] backdrop-blur-md">
                          <Clock className="h-3.5 w-3.5 text-[#C8B69E]" />
                          <span>{formattedTimer}</span>
                        </div>
                        <div className="rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0C]/80 px-3.5 py-2 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#F4F1EA] backdrop-blur-md">
                          {webrtcStatus === 'live'
                            ? 'AI Overlay Active'
                            : webrtcStatus === 'connecting'
                              ? 'Linking AI...'
                              : 'Local Preview'}
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={toggleCamera}
                    className="inline-flex items-center gap-2 rounded-full border border-[rgba(244,241,234,0.2)] bg-[#0B0B0C]/80 px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[#F4F1EA] backdrop-blur-md transition-colors hover:border-[#C8B69E]"
                  >
                    {cameraActive ? (
                      <>
                        <CameraOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Disable Camera</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Enable Camera</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Bottom Form Cue Bar (ONLY real backend data — zero hardcoded numbers) */}
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8B69E]">
                      {wsConnected ? 'Live Form Feedback' : 'Studio Status'}
                    </p>
                    <p className="font-block mt-1 text-lg text-[#F4F1EA] md:text-2xl">
                      {formCue}
                    </p>
                  </div>

                  {liveMetricEntries.length > 0 && (
                    <div className="flex flex-wrap gap-5 font-mono-tabular text-xs">
                      {liveMetricEntries.slice(0, 3).map(([key, value]) => (
                        <div key={key}>
                          <span className="block text-[10px] uppercase text-[#9E998E]">
                            {formatMetricLabel(key)}
                          </span>
                          <span className="text-sm font-bold text-[#F4F1EA]">
                            {formatMetricValue(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {studioError && (
                <p className="mt-4 rounded-xl border border-[#C45B3B]/45 bg-[#F3DCD6] px-4 py-3 text-xs font-medium text-[#7A2312]">
                  {studioError}
                </p>
              )}

              {lastEndedSummary && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#5E7258]/40 bg-[#DCE4D3] px-5 py-4">
                  <div className="flex items-center gap-3 text-xs font-medium text-[#283B24]">
                    <CheckCircle2 className="h-4 w-4 text-[#5E7258]" strokeWidth={2} />
                    <span>{lastEndedSummary}</span>
                  </div>
                  <Link
                    to="/history"
                    className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B0B0C] underline underline-offset-4"
                  >
                    View Training Log →
                  </Link>
                </div>
              )}
            </div>

            {/* Right: Live Telemetry & Locked Plan */}
            <div className="flex flex-col gap-6 lg:col-span-4">
              {/* Live Session Telemetry */}
              <div
                className={`rounded-3xl border p-6 ${
                  isLight
                    ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]'
                    : 'border-[rgba(244,241,234,0.12)] bg-[#141416]'
                }`}
              >
                <div
                  className={`flex items-center justify-between border-b pb-4 ${
                    isLight
                      ? 'border-[rgba(11,11,12,0.12)]'
                      : 'border-[rgba(244,241,234,0.1)]'
                  }`}
                >
                  <span
                    className={`text-label-bold ${
                      isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                    }`}
                  >
                    Session Telemetry
                  </span>
                  <Activity
                    className={`h-4 w-4 ${
                      isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                    }`}
                    strokeWidth={2}
                  />
                </div>

                <div className="mt-6 grid grid-cols-3 gap-2.5 text-center sm:gap-4">
                  <div
                    className={`rounded-2xl border p-3 sm:p-4 ${
                      isLight
                        ? 'border-[rgba(11,11,12,0.1)] bg-[#EEF1DA]'
                        : 'border-[rgba(244,241,234,0.08)] bg-[#0B0B0C]'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] ${
                        isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                      }`}
                    >
                      Set Reps
                    </p>
                    <p className="font-mono-tabular mt-2 text-2xl font-bold sm:text-3xl">
                      {progress.current_set_reps}
                    </p>
                  </div>
                  <div
                    className={`rounded-2xl border p-3 sm:p-4 ${
                      isLight
                        ? 'border-[rgba(11,11,12,0.1)] bg-[#EEF1DA]'
                        : 'border-[rgba(244,241,234,0.08)] bg-[#0B0B0C]'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] ${
                        isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                      }`}
                    >
                      Sets
                    </p>
                    <p
                      className={`font-mono-tabular mt-2 text-2xl font-bold sm:text-3xl ${
                        isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                      }`}
                    >
                      {progress.completed_sets}
                      <span
                        className={`text-xs sm:text-sm ${
                          isLight ? 'text-[#0B0B0C]/50' : 'text-[#9E998E]'
                        }`}
                      >
                        /{sets}
                      </span>
                    </p>
                  </div>
                  <div
                    className={`rounded-2xl border p-3 sm:p-4 ${
                      isLight
                        ? 'border-[rgba(11,11,12,0.1)] bg-[#EEF1DA]'
                        : 'border-[rgba(244,241,234,0.08)] bg-[#0B0B0C]'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] ${
                        isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                      }`}
                    >
                      Total
                    </p>
                    <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#7FA68A] sm:text-3xl">
                      {progress.total_reps}
                    </p>
                  </div>
                </div>

                {/* Live Form Metrics */}
                <div className="mt-5 border-t border-[rgba(11,11,12,0.1)] pt-4">
                  <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                    Live Form Metrics
                  </p>
                  {liveMetricEntries.length === 0 ? (
                    <p className="mt-2 text-xs text-[#0B0B0C]/60">
                      {!workout
                        ? 'Start the workout to begin receiving live pose metrics.'
                        : webrtcStatus === 'connecting'
                          ? 'Connecting live tracking stream...'
                          : webrtcStatus === 'failed'
                            ? 'Live tracking is unavailable — check the message below the video.'
                            : 'Stream connected — step back so your full body is visible in frame.'}
                    </p>
                  ) : (
                    <div className="mt-2.5 space-y-1.5">
                      {liveMetricEntries.map(([key, value]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between rounded-xl bg-[#EEF1DA]/80 px-3 py-2 font-mono-tabular text-xs"
                        >
                          <span className="uppercase text-[#0B0B0C]/65">
                            {formatMetricLabel(key)}
                          </span>
                          <span className="font-bold text-[#0B0B0C]">
                            {formatMetricValue(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {coachText && (
                  <div
                    className={`mt-4 rounded-2xl border px-4 py-3 text-sm font-medium ${
                      isLight
                        ? 'border-[#C45B3B]/35 bg-[#F3DCD6]/60 text-[#0B0B0C]'
                        : 'border-[#C8B69E]/35 bg-[#0B0B0C] text-[#F4F1EA]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#C45B3B]">
                        AI Coach
                      </span>
                      {audioStatus === 'blocked' && (
                        <button
                          type="button"
                          onClick={playNextCoachAudio}
                          className="rounded-full bg-[#C45B3B] px-2 py-0.5 font-mono-tabular text-[9px] font-bold uppercase text-white"
                        >
                          Tap to Unmute
                        </button>
                      )}
                      {audioStatus === 'no-audio' && (
                        <span className="font-mono-tabular text-[9px] uppercase text-[#0B0B0C]/55">
                          Text only
                        </span>
                      )}
                    </div>
                    {coachText}
                  </div>
                )}
              </div>

              {/* Locked Movement Plan (Read-Only) */}
              <div
                className={`rounded-3xl border p-6 ${
                  isLight
                    ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]'
                    : 'border-[rgba(244,241,234,0.12)] bg-[#141416]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p
                    className={`text-label-bold ${
                      isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                    }`}
                  >
                    Active Plan
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(11,11,12,0.14)] bg-[#EEF1DA] px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] text-[#0B0B0C]/65">
                    <Lock className="h-3 w-3" />
                    Locked
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] px-4 py-3.5">
                    <span className="block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                      Exercise
                    </span>
                    <span className="font-block mt-1 block text-lg text-[#0B0B0C]">
                      {selectedExercise}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] px-4 py-3.5">
                      <span className="block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                        Target Sets
                      </span>
                      <span className="font-mono-tabular mt-1 block text-2xl font-bold text-[#0B0B0C]">
                        {sets}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] px-4 py-3.5">
                      <span className="block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                        Reps / Set
                      </span>
                      <span className="font-mono-tabular mt-1 block text-2xl font-bold text-[#0B0B0C]">
                        {repsPerSet}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-[rgba(11,11,12,0.12)] pt-5">
                    {!workout ? (
                      <button
                        type="button"
                        onClick={handleStartWorkout}
                        className={`flex w-full items-center justify-center gap-2.5 rounded-full py-4 text-xs font-extrabold uppercase tracking-[0.2em] transition-colors ${
                          isLight
                            ? 'bg-[#0B0B0C] text-[#EEF1DA] hover:bg-[#C45B3B]'
                            : 'bg-[#F4F1EA] text-[#0B0B0C] hover:bg-[#C8B69E]'
                        }`}
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>{cameraActive ? 'Start Workout' : 'Enable Camera & Start'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEndWorkout}
                        className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[#D99B52] bg-[#D99B52]/15 py-4 text-xs font-extrabold uppercase tracking-[0.2em] transition-colors hover:bg-[#D99B52] hover:text-[#0B0B0C]"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        <span>End Workout</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
