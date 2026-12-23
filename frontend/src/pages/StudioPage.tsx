import {
  Activity,
  Camera,
  CameraOff,
  CheckCircle2,
  Play,
  Square,
  UserCheck,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { MOVEMENTS } from '../data/movements'
import { apiClient } from '../services/apiClient'
import type {
  ExerciseName,
  SessionResponse,
  WorkoutProgress,
  WorkoutSession,
} from '../types/api'

export function StudioPage() {
  const { isLight } = useTheme()
  const [searchParams] = useSearchParams()
  const initialExercise = searchParams.get('exercise') as ExerciseName | null

  const [session, setSession] = useState<SessionResponse | null>(() =>
    apiClient.getStoredSession(),
  )
  const [usernameInput, setUsernameInput] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)

  const [exercises, setExercises] = useState<ExerciseName[]>([])
  const [selectedExercise, setSelectedExercise] = useState<ExerciseName>(
    initialExercise ?? 'Squats',
  )
  const [sets, setSets] = useState(3)
  const [repsPerSet, setRepsPerSet] = useState(10)

  const [workout, setWorkout] = useState<WorkoutSession | null>(null)
  const [progress, setProgress] = useState<WorkoutProgress>({
    total_reps: 0,
    completed_sets: 0,
    current_set_reps: 0,
  })
  const [poseDetected, setPoseDetected] = useState(false)
  const [formCue, setFormCue] = useState('Awaiting calibration')
  const [jointAngle, setJointAngle] = useState<number>(172)
  const [symmetryScore, setSymmetryScore] = useState<number>(96)
  const [studioError, setStudioError] = useState<string | null>(null)
  const [lastEndedSummary, setLastEndedSummary] = useState<string | null>(null)

  const [cameraActive, setCameraActive] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const unsubRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    apiClient.getExercises().then((res) => {
      setExercises(res.exercises)
      if (initialExercise && res.exercises.includes(initialExercise)) {
        setSelectedExercise(initialExercise)
      } else {
        setSelectedExercise(res.defaults.exercise)
        setSets(res.defaults.sets)
        setRepsPerSet(res.defaults.reps_per_set)
      }
    })
  }, [initialExercise])

  useEffect(() => {
    return () => {
      unsubRef.current?.()
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const selectedSpec =
    MOVEMENTS.find((m) => m.name === selectedExercise) ?? MOVEMENTS[0]

  async function handleSignIn(e: FormEvent) {
    e.preventDefault()
    setAuthError(null)
    try {
      const created = await apiClient.openSession(usernameInput)
      setSession(created)
      setUsernameInput('')
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to open session')
    }
  }

  async function toggleCamera() {
    if (cameraActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
      setCameraActive(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setCameraActive(true)
    } catch {
      setStudioError(
        'Webcam unavailable or permission declined — running with Studio visual preview.',
      )
    }
  }

  async function handleStartWorkout() {
    setStudioError(null)
    setLastEndedSummary(null)
    try {
      const active = await apiClient.startWorkout({
        exercise: selectedExercise,
        sets,
        reps_per_set: repsPerSet,
      })
      setWorkout(active)
      setProgress(active.progress)
      setPoseDetected(active.form.pose_detected)
      setFormCue('Align full body in frame')

      unsubRef.current?.()
      unsubRef.current = apiClient.subscribeWorkoutEvents(
        active.workout_id,
        (evt) => {
          setProgress(evt.progress)
          setPoseDetected(evt.form.pose_detected)
          if (typeof evt.form.cue === 'string') setFormCue(evt.form.cue)
          if (typeof evt.form.joint_angle === 'number') {
            setJointAngle(evt.form.joint_angle)
          }
          if (typeof evt.form.symmetry_score === 'number') {
            setSymmetryScore(evt.form.symmetry_score)
          }
        },
      )
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Could not start workout')
    }
  }

  async function handleEndWorkout() {
    if (!workout) return
    unsubRef.current?.()
    unsubRef.current = null
    try {
      await apiClient.endWorkout(workout.workout_id)
      setLastEndedSummary(
        `Session logged: ${progress.total_reps} reps across ${Math.max(
          1,
          progress.completed_sets,
        )} set(s) of ${workout.plan.exercise}.`,
      )
      setWorkout(null)
      setPoseDetected(false)
      setFormCue('Session archived to Training Log')
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Could not end workout')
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
                  isLight
                    ? 'border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] text-[#0B0B0C]/70'
                    : 'border-[rgba(244,241,234,0.16)] text-[#9E998E]'
                }`}
              >
                {apiClient.isMockMode ? 'Mock Engine · Ready for FastAPI' : 'Live'}
              </span>
            </div>
            <h1 className="font-block mt-3 text-[clamp(1.65rem,4.4vw,3.8rem)] leading-[0.94]">
              FORM TELEMETRY{' '}
              <span className={isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'}>
                CONSOLE.
              </span>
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
            className={`mx-auto mt-16 max-w-xl rounded-3xl border p-8 md:p-12 ${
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
              Step 01 — Athlete Session
            </p>
            <h2 className="font-block mt-3 text-2xl md:text-3xl">
              IDENTIFY YOUR PROFILE.
            </h2>
            <p
              className={`font-body-lg mt-4 ${
                isLight ? 'text-[#0B0B0C]/75' : 'text-[#9E998E]'
              }`}
            >
              Mirrors{' '}
              <code
                className={`font-mono-tabular text-sm font-bold ${
                  isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                }`}
              >
                POST /sessions
              </code>
              . Enter a handle to initialize your studio session and persist
              completed sets to your training log.
            </p>

            <form onSubmit={handleSignIn} className="mt-8 space-y-5">
              <div>
                <label
                  className={`text-label-bold block ${
                    isLight ? 'text-[#0B0B0C]/70' : 'text-[#9E998E]'
                  }`}
                >
                  Athlete Handle
                </label>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="e.g. elena_vance"
                  className={`mt-2 w-full rounded-xl border px-4 py-4 text-base font-medium focus:outline-none ${
                    isLight
                      ? 'border-[rgba(11,11,12,0.2)] bg-[#EEF1DA] text-[#0B0B0C] placeholder:text-[#0B0B0C]/40 focus:border-[#0B0B0C]'
                      : 'border-[rgba(244,241,234,0.16)] bg-[#0B0B0C] text-[#F4F1EA] placeholder:text-[#9E998E]/50 focus:border-[#C8B69E]'
                  }`}
                />
              </div>
              {authError && (
                <p className="text-sm font-semibold text-[#D99B52]">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                className={`w-full rounded-full py-4 text-xs font-extrabold uppercase tracking-[0.22em] transition-colors ${
                  isLight
                    ? 'bg-[#0B0B0C] text-[#EEF1DA] hover:bg-[#C45B3B]'
                    : 'bg-[#F4F1EA] text-[#0B0B0C] hover:bg-[#C8B69E]'
                }`}
              >
                Open Session
              </button>
            </form>
          </section>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Camera / Visual Pose Viewport */}
            <div className="lg:col-span-8">
              <div className="relative min-h-[290px] w-full overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.14)] bg-[#141416] sm:min-h-0 sm:aspect-[16/10]">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                ) : (
                  <img
                    src={selectedSpec.image}
                    alt={selectedSpec.name}
                    style={{ objectPosition: selectedSpec.focalPoint }}
                    className="editorial-photo h-full w-full object-cover opacity-65"
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/90 via-transparent to-[#0B0B0C]/45" />

                {/* Top HUD Bar */}
                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
                  <div className="flex items-center gap-3 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0C]/75 px-4 py-2 backdrop-blur-md">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        poseDetected ? 'bg-[#7FA68A] animate-pulse' : 'bg-[#D99B52]'
                      }`}
                    />
                    <span className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#F4F1EA]">
                      {poseDetected ? 'Pose Locked' : 'Standby'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={toggleCamera}
                    className="inline-flex items-center gap-2 rounded-full border border-[rgba(244,241,234,0.2)] bg-[#0B0B0C]/75 px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[#F4F1EA] backdrop-blur-md transition-colors hover:border-[#C8B69E]"
                  >
                    {cameraActive ? (
                      <>
                        <CameraOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Disable Camera</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Enable Webcam</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Center Biomechanics Reticle */}
                {workout && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-44 rounded-full border border-dashed border-[#C8B69E]/35" />
                  </div>
                )}

                {/* Bottom Form Cue Bar */}
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8B69E]">
                      Live Form Feedback
                    </p>
                    <p className="font-block mt-1 text-xl text-[#F4F1EA] md:text-2xl">
                      {formCue}
                    </p>
                  </div>
                  <div className="flex gap-6 font-mono-tabular text-xs">
                    <div>
                      <span className="block text-[10px] uppercase text-[#9E998E]">
                        Joint Angle
                      </span>
                      <span className="text-base text-[#F4F1EA]">{jointAngle}°</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#9E998E]">
                        Symmetry
                      </span>
                      <span className="text-base text-[#7FA68A]">{symmetryScore}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {studioError && (
                <p className="mt-4 rounded-xl border border-[#D99B52]/30 bg-[#D99B52]/10 px-4 py-3 text-xs text-[#D99B52]">
                  {studioError}
                </p>
              )}

              {lastEndedSummary && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#7FA68A]/35 bg-[#7FA68A]/10 px-5 py-4">
                  <div className="flex items-center gap-3 text-xs text-[#F4F1EA]">
                    <CheckCircle2 className="h-4 w-4 text-[#7FA68A]" strokeWidth={1.5} />
                    <span>{lastEndedSummary}</span>
                  </div>
                  <Link
                    to="/history"
                    className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#C8B69E] underline underline-offset-4"
                  >
                    View Training Log →
                  </Link>
                </div>
              )}
            </div>

            {/* Right: Configurator & Live Telemetry Rail */}
            <div className="flex flex-col gap-6 lg:col-span-4">
              {/* Live Telemetry Card */}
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
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.14em] ${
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
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.14em] ${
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
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.14em] ${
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
              </div>

              {/* Workout Plan Configurator */}
              <div
                className={`rounded-3xl border p-6 ${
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
                  Movement Configuration
                </p>

                <div className="mt-5 space-y-5">
                  <div>
                    <label
                      className={`block text-xs font-bold uppercase tracking-[0.16em] ${
                        isLight ? 'text-[#0B0B0C]/70' : 'text-[#9E998E]'
                      }`}
                    >
                      Exercise
                    </label>
                    <select
                      disabled={Boolean(workout)}
                      value={selectedExercise}
                      onChange={(e) =>
                        setSelectedExercise(e.target.value as ExerciseName)
                      }
                      className={`mt-2 w-full rounded-xl border px-4 py-3.5 text-base font-medium focus:outline-none disabled:opacity-50 ${
                        isLight
                          ? 'border-[rgba(11,11,12,0.18)] bg-[#EEF1DA] text-[#0B0B0C] focus:border-[#0B0B0C]'
                          : 'border-[rgba(244,241,234,0.16)] bg-[#0B0B0C] text-[#F4F1EA] focus:border-[#C8B69E]'
                      }`}
                    >
                      {exercises.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        className={`block text-xs font-bold uppercase tracking-[0.16em] ${
                          isLight ? 'text-[#0B0B0C]/70' : 'text-[#9E998E]'
                        }`}
                      >
                        Target Sets (0–50)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        disabled={Boolean(workout)}
                        value={sets}
                        onChange={(e) =>
                          setSets(Math.max(0, Math.min(50, Number(e.target.value))))
                        }
                        className={`font-mono-tabular mt-2 w-full rounded-xl border px-4 py-3.5 text-base font-bold focus:outline-none disabled:opacity-50 ${
                          isLight
                            ? 'border-[rgba(11,11,12,0.18)] bg-[#EEF1DA] text-[#0B0B0C] focus:border-[#0B0B0C]'
                            : 'border-[rgba(244,241,234,0.16)] bg-[#0B0B0C] text-[#F4F1EA] focus:border-[#C8B69E]'
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-bold uppercase tracking-[0.16em] ${
                          isLight ? 'text-[#0B0B0C]/70' : 'text-[#9E998E]'
                        }`}
                      >
                        Reps / Set (0–50)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        disabled={Boolean(workout)}
                        value={repsPerSet}
                        onChange={(e) =>
                          setRepsPerSet(
                            Math.max(0, Math.min(50, Number(e.target.value))),
                          )
                        }
                        className={`font-mono-tabular mt-2 w-full rounded-xl border px-4 py-3.5 text-base font-bold focus:outline-none disabled:opacity-50 ${
                          isLight
                            ? 'border-[rgba(11,11,12,0.18)] bg-[#EEF1DA] text-[#0B0B0C] focus:border-[#0B0B0C]'
                            : 'border-[rgba(244,241,234,0.16)] bg-[#0B0B0C] text-[#F4F1EA] focus:border-[#C8B69E]'
                        }`}
                      />
                    </div>
                  </div>

                  <div
                    className={`border-t pt-5 ${
                      isLight
                        ? 'border-[rgba(11,11,12,0.12)]'
                        : 'border-[rgba(244,241,234,0.1)]'
                    }`}
                  >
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
                        <span>Start Workout</span>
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
