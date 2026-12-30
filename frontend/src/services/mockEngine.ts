import type {
  AuthRequest,
  DailyHistoryEntry,
  EndWorkoutResponse,
  ExerciseName,
  ExercisesResponse,
  RegisterResponse,
  SessionResponse,
  WebRTCAnswerResponse,
  WebRTCOfferRequest,
  WorkoutPlanRequest,
  WorkoutProgressEvent,
  WorkoutSession,
} from '../types/api'

const STORAGE_SESSION_KEY = 'spotter_mock_session'
const STORAGE_HISTORY_KEY = 'spotter_mock_history'

const EXERCISES: ExerciseName[] = [
  'Squats',
  'Reverse lunges',
  'Romanian deadlifts',
  'Glute bridges',
  'Calf raises',
  'Push-ups',
  'Dumbbell rows',
  'Shoulder Press',
  'Biceps Curls (Dumbbell)',
  'Tricep extensions',
  'Lunges',
  'Pull-ups',
  'Vertical Jumps',
]

const SEED_HISTORY: DailyHistoryEntry[] = [
  {
    exercise: 'Squats',
    date: '2026-12-15',
    reps: 30,
    sets: 3,
    time_seconds: 184.5,
  },
  {
    exercise: 'Push-ups',
    date: '2026-12-15',
    reps: 45,
    sets: 3,
    time_seconds: 142.0,
  },
  {
    exercise: 'Pull-ups',
    date: '2026-12-14',
    reps: 24,
    sets: 3,
    time_seconds: 165.2,
  },
  {
    exercise: 'Shoulder Press',
    date: '2026-12-14',
    reps: 30,
    sets: 3,
    time_seconds: 158.8,
  },
  {
    exercise: 'Lunges',
    date: '2026-12-12',
    reps: 36,
    sets: 3,
    time_seconds: 210.4,
  },
  {
    exercise: 'Biceps Curls (Dumbbell)',
    date: '2026-12-11',
    reps: 36,
    sets: 3,
    time_seconds: 132.0,
  },
]

const FORM_CUES: Record<ExerciseName, string[]> = {
  Squats: ['Depth verified', 'Drive knees out', 'Chest proud through ascent'],
  'Reverse lunges': ['Controlled step back', 'Torso tall', 'Drive through front heel'],
  'Romanian deadlifts': ['Hips back', 'Bar close to shins', 'Neutral spine'],
  'Glute bridges': ['Full hip extension', 'Brace core at peak', 'Soft descent'],
  'Calf raises': ['Pause at peak', 'Full stretch at bottom', 'Slow eccentric'],
  'Push-ups': ['Plank line locked', 'Elbows tracking 45°', 'Full lockout'],
  'Dumbbell rows': ['Pull elbow to hip', 'Keep hips square', 'Squeeze lats'],
  'Shoulder Press': ['Ribcage stacked', 'Vertical bar path', 'Full overhead lockout'],
  'Biceps Curls (Dumbbell)': ['Elbows pinned', 'Controlled eccentric', 'Peak contraction'],
  'Tricep extensions': ['Upper arms locked', 'Full elbow extension', 'No torso swing'],
  Lunges: ['90/90 split clean', 'Pelvis level', 'Drive through front heel'],
  'Pull-ups': ['Scapula engaged', 'Chin clears bar', 'Full dead-hang reset'],
  'Vertical Jumps': ['Explosive triple extension', 'Soft knee absorption'],
}

let activeWorkout: WorkoutSession | null = null
let workoutStartedAtMs = 0

function readHistory(): DailyHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(SEED_HISTORY))
      return [...SEED_HISTORY]
    }
    return JSON.parse(raw) as DailyHistoryEntry[]
  } catch {
    return [...SEED_HISTORY]
  }
}

function writeHistory(entries: DailyHistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(entries))
  } catch {
    // Ignore storage quota errors in mock mode
  }
}

export const mockEngine = {
  getStoredSession(): SessionResponse | null {
    try {
      const raw = localStorage.getItem(STORAGE_SESSION_KEY)
      return raw ? (JSON.parse(raw) as SessionResponse) : null
    } catch {
      return null
    }
  },

  async openSession(username: string): Promise<SessionResponse> {
    const clean = username.trim()
    if (!clean) {
      throw new Error('Username is required')
    }
    const session: SessionResponse = {
      user_id: Math.abs(
        clean.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7),
      ) % 9000 + 100,
      username: clean,
    }
    try {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session))
    } catch {
      // Ignore storage errors
    }
    return session
  },

  async register(body: AuthRequest): Promise<RegisterResponse> {
    const clean = body.username.trim()
    if (!clean) throw new Error('Username is required')
    if (body.password.length < 8) {
      throw new Error('Password must be at least 8 characters')
    }
    const session = await this.openSession(clean)
    return {
      message: 'User registered successfully',
      redirect_to: '/auth/login',
      user_id: session.user_id,
      username: session.username,
    }
  },

  async login(body: AuthRequest): Promise<SessionResponse> {
    if (body.password.length < 8) {
      throw new Error('Invalid username or password')
    }
    return this.openSession(body.username)
  },

  async logout(): Promise<{ message: string }> {
    try {
      localStorage.removeItem(STORAGE_SESSION_KEY)
    } catch {
      // Ignore storage errors
    }
    return { message: 'Logged out' }
  },

  async getExercises(): Promise<ExercisesResponse> {
    return {
      exercises: EXERCISES,
      defaults: {
        exercise: 'Squats',
        sets: 3,
        reps_per_set: 10,
      },
    }
  },

  async startWorkout(plan: WorkoutPlanRequest): Promise<WorkoutSession> {
    const session = this.getStoredSession()
    if (!session) {
      throw new Error('Please sign in to start a session')
    }
    if (activeWorkout) {
      throw new Error('This session already has an active workout')
    }
    workoutStartedAtMs = Date.now()
    activeWorkout = {
      workout_id: crypto.randomUUID(),
      user_id: session.user_id,
      plan: { ...plan },
      started_at: new Date().toISOString(),
      progress: {
        total_reps: 0,
        completed_sets: 0,
        current_set_reps: 0,
      },
      form: {
        pose_detected: false,
        cue: 'Align full body in frame',
        joint_angle: 172,
        symmetry_score: 96,
      },
    }
    return structuredClone(activeWorkout)
  },

  async endWorkout(workoutId: string): Promise<EndWorkoutResponse> {
    if (!activeWorkout || activeWorkout.workout_id !== workoutId) {
      throw new Error('Workout not found')
    }
    const finished = activeWorkout
    activeWorkout = null

    const elapsed = Math.max(12, (Date.now() - workoutStartedAtMs) / 1000)
    if (finished.progress.total_reps > 0) {
      const today = new Date().toISOString().slice(0, 10)
      const history = readHistory()
      const existing = history.find(
        (h) => h.date === today && h.exercise === finished.plan.exercise,
      )
      const setsToAdd = Math.max(1, finished.progress.completed_sets)
      if (existing) {
        existing.reps += finished.progress.total_reps
        existing.sets += setsToAdd
        existing.time_seconds = Number((existing.time_seconds + elapsed).toFixed(1))
      } else {
        history.unshift({
          exercise: finished.plan.exercise,
          date: today,
          reps: finished.progress.total_reps,
          sets: setsToAdd,
          time_seconds: Number(elapsed.toFixed(1)),
        })
      }
      writeHistory(history)
    }

    return { workout_id: workoutId, status: 'ended' }
  },

  async getWorkoutHistory(): Promise<DailyHistoryEntry[]> {
    return readHistory()
  },

  async sendWebRTCOffer(_workoutId: string, offer: WebRTCOfferRequest): Promise<WebRTCAnswerResponse> {
    return {
      sdp: offer.sdp,
      type: 'answer',
    }
  },

  subscribeWorkoutEvents(
    workoutId: string,
    onEvent: (event: WorkoutProgressEvent) => void,
  ): () => void {
    let tick = 0
    const cues = activeWorkout ? FORM_CUES[activeWorkout.plan.exercise] : ['Form locked']

    const interval = window.setInterval(() => {
      if (!activeWorkout || activeWorkout.workout_id !== workoutId) {
        window.clearInterval(interval)
        return
      }
      tick += 1
      const { sets, reps_per_set } = activeWorkout.plan
      const totalReps = activeWorkout.progress.total_reps + 1
      const hasTarget = sets > 0 && reps_per_set > 0
      const completedSets = hasTarget ? Math.floor(totalReps / reps_per_set) : 0
      const currentSetReps = hasTarget ? totalReps % reps_per_set : totalReps

      activeWorkout.progress = {
        total_reps: totalReps,
        completed_sets: completedSets,
        current_set_reps: currentSetReps,
      }
      activeWorkout.form = {
        pose_detected: true,
        cue: cues[tick % cues.length],
        joint_angle: 88 + (tick % 14),
        symmetry_score: 94 + (tick % 6),
      }

      onEvent({
        type: 'workout_progress',
        progress: { ...activeWorkout.progress },
        form: { ...activeWorkout.form },
      })
    }, 1800)

    return () => window.clearInterval(interval)
  },
}
