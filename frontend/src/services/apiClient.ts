import type {
  AuthRequest,
  CoachFeedbackEvent,
  DailyHistoryEntry,
  EndWorkoutResponse,
  ExercisesResponse,
  RegisterResponse,
  SessionResponse,
  WebRTCAnswerResponse,
  WebRTCOfferRequest,
  WorkoutPlanRequest,
  WorkoutProgressEvent,
  WorkoutSocketEvent,
  WorkoutSession,
} from '../types/api'
import { mockEngine } from './mockEngine'

const API_MODE = import.meta.env.VITE_API_MODE ?? 'mock'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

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
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? 'Request failed')
  }
  return res.json() as Promise<T>
}

export const apiClient = {
  isMockMode: API_MODE !== 'live',

  getStoredSession(): SessionResponse | null {
    return this.isMockMode ? mockEngine.getStoredSession() : null
  },

  async openSession(username: string): Promise<SessionResponse> {
    if (this.isMockMode) {
      return mockEngine.openSession(username)
    }
    return requestJson<SessionResponse>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ username }),
    })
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
    return requestJson<SessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  async logout(): Promise<{ message: string }> {
    if (this.isMockMode) {
      return mockEngine.logout()
    }
    return requestJson<{ message: string }>('/auth/logout', {
      method: 'POST',
    })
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
    return requestJson<DailyHistoryEntry[]>('/workout-history')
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
    const wsUrl = API_BASE_URL.replace(/^http/, 'ws')
    const socket = new WebSocket(`${wsUrl}/workouts/${workoutId}/events`)
    socket.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(msg.data) as WorkoutSocketEvent
        if (parsed.type === 'workout_progress') {
          onEvent(parsed)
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
