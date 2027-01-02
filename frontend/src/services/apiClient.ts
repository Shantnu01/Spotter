import type {
  AuthRequest,
  CatalogExercise,
  CoachFeedbackEvent,
  DailyHistoryEntry,
  EndWorkoutResponse,
  ExercisesResponse,
  FitnessProfile,
  FitnessProfileUpdate,
  RecommendationActionRequest,
  RecommendationsResponse,
  RegisterResponse,
  SessionResponse,
  TodaysWorkoutResponse,
  WebRTCAnswerResponse,
  WebRTCOfferRequest,
  WorkoutPlanRequest,
  WorkoutProgressEvent,
  WorkoutSession,
  WorkoutSocketEvent,
} from '../types/api'
import { mockEngine } from './mockEngine'

const API_MODE = import.meta.env.VITE_API_MODE ?? 'mock'
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')
const LIVE_SESSION_STORAGE_KEY = 'spotter_live_profile'

function readLiveSession(): SessionResponse | null {
  try {
    const raw = sessionStorage.getItem(LIVE_SESSION_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SessionResponse) : null
  } catch {
    return null
  }
}

function writeLiveSession(session: SessionResponse | null): void {
  try {
    if (session) {
      sessionStorage.setItem(LIVE_SESSION_STORAGE_KEY, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(LIVE_SESSION_STORAGE_KEY)
    }
    window.dispatchEvent(new Event('spotter:auth-changed'))
  } catch {
    // Ignore storage quota errors
  }
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function buildWebSocketUrl(path: string): string {
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    return `${API_BASE_URL.replace(/^http/i, 'ws')}${path}`
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}${API_BASE_URL}${path}`
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })
  if (!res.ok) {
    if (res.status === 401) {
      writeLiveSession(null)
    }
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new ApiError(err.detail ?? 'Request failed', res.status)
  }
  return res.json() as Promise<T>
}

export const apiClient = {
  isMockMode: API_MODE !== 'live',

  getStoredSession(): SessionResponse | null {
    return this.isMockMode ? mockEngine.getStoredSession() : readLiveSession()
  },

  async checkHealth(): Promise<{ status: string }> {
    if (this.isMockMode) {
      return { status: 'mock' }
    }
    return requestJson<{ status: string }>('/health')
  },

  async openSession(username: string): Promise<SessionResponse> {
    if (this.isMockMode) {
      return mockEngine.openSession(username)
    }
    const session = await requestJson<SessionResponse>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ username }),
    })
    writeLiveSession(session)
    return session
  },

  async register(body: AuthRequest): Promise<RegisterResponse> {
    if (this.isMockMode) {
      return mockEngine.register(body)
    }
    return requestJson<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async login(body: AuthRequest): Promise<SessionResponse> {
    if (this.isMockMode) {
      return mockEngine.login(body)
    }
    const session = await requestJson<SessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    writeLiveSession(session)
    return session
  },

  async logout(): Promise<{ message: string }> {
    if (this.isMockMode) {
      return mockEngine.logout()
    }
    try {
      return await requestJson<{ message: string }>('/auth/logout', {
        method: 'POST',
      })
    } finally {
      writeLiveSession(null)
    }
  },

  async getProfile(): Promise<FitnessProfile> {
    return requestJson<FitnessProfile>('/profile')
  },

  async updateProfile(body: FitnessProfileUpdate): Promise<FitnessProfile> {
    return requestJson<FitnessProfile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  async getEligibleExercises(): Promise<{ exercises: CatalogExercise[] }> {
    return requestJson<{ exercises: CatalogExercise[] }>('/exercises/eligible')
  },

  async getRecommendations(): Promise<RecommendationsResponse> {
    return requestJson<RecommendationsResponse>('/recommendations')
  },

  async actOnRecommendation(
    slotIndex: number,
    body: RecommendationActionRequest,
  ): Promise<RecommendationsResponse> {
    return requestJson<RecommendationsResponse>(`/recommendations/${slotIndex}/action`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async getTodaysWorkout(): Promise<TodaysWorkoutResponse> {
    return requestJson<TodaysWorkoutResponse>('/workouts/today')
  },

  async getExercises(): Promise<ExercisesResponse> {
    if (this.isMockMode) {
      return mockEngine.getExercises()
    }
    return requestJson<ExercisesResponse>('/exercises')
  },

  async startWorkout(plan: WorkoutPlanRequest): Promise<WorkoutSession> {
    if (this.isMockMode) {
      return mockEngine.startWorkout(plan)
    }
    return requestJson<WorkoutSession>('/workouts', {
      method: 'POST',
      body: JSON.stringify(plan),
    })
  },

  async endWorkout(workoutId: string): Promise<EndWorkoutResponse> {
    if (this.isMockMode) {
      return mockEngine.endWorkout(workoutId)
    }
    return requestJson<EndWorkoutResponse>(`/workouts/${workoutId}/end`, {
      method: 'POST',
    })
  },

  async getWorkoutHistory(): Promise<DailyHistoryEntry[]> {
    if (this.isMockMode) {
      return mockEngine.getWorkoutHistory()
    }
    const rows = await requestJson<DailyHistoryEntry[]>('/workout-history')
    return rows.map((row) => ({
      exercise: row.exercise,
      date: row.date,
      reps: Number(row.reps ?? 0),
      sets: Number(row.sets ?? 0),
      time_seconds: Number(row.time_seconds ?? 0),
    }))
  },

  async sendWebRTCOffer(
    workoutId: string,
    offer: WebRTCOfferRequest,
  ): Promise<WebRTCAnswerResponse> {
    if (this.isMockMode) {
      return mockEngine.sendWebRTCOffer(workoutId, offer)
    }
    return requestJson<WebRTCAnswerResponse>(`/workouts/${workoutId}/webrtc/offer`, {
      method: 'POST',
      body: JSON.stringify(offer),
    })
  },

  subscribeWorkoutEvents(
    workoutId: string,
    onEvent: (event: WorkoutProgressEvent) => void,
    onClose?: () => void,
    onCoachFeedback?: (event: CoachFeedbackEvent) => void,
  ): () => void {
    if (this.isMockMode) {
      return mockEngine.subscribeWorkoutEvents(workoutId, onEvent)
    }
    const socket = new WebSocket(buildWebSocketUrl(`/workouts/${workoutId}/events`))
    socket.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(msg.data) as WorkoutSocketEvent
        if (parsed.type === 'workout_progress') {
          onEvent({
            type: 'workout_progress',
            progress: parsed.progress,
            form: parsed.form ?? { pose_detected: false },
          })
        } else if (parsed.type === 'coach_feedback') {
          onCoachFeedback?.(parsed)
        }
      } catch {
        // Ignore malformed messages
      }
    }
    socket.onclose = () => onClose?.()
    return () => socket.close()
  },
}
