export type ExerciseName =
  | 'Squats'
  | 'Reverse lunges'
  | 'Romanian deadlifts'
  | 'Glute bridges'
  | 'Calf raises'
  | 'Push-ups'
  | 'Dumbbell rows'
  | 'Shoulder Press'
  | 'Biceps Curls (Dumbbell)'
  | 'Tricep extensions'
  | 'Lunges'
  | 'Pull-ups'
  | 'Vertical Jumps'

export interface SessionRequest {
  username: string
}

export interface AuthRequest {
  username: string
  password: string
}

export interface RegisterResponse {
  message: string
  redirect_to: string
  user_id: number
  username: string
}

export interface SessionResponse {
  user_id: number
  username: string
}

export interface WorkoutPlanRequest {
  exercise: ExerciseName
  sets: number
  reps_per_set: number
}

export interface ExercisesResponse {
  exercises: ExerciseName[]
  defaults: WorkoutPlanRequest
}

export interface WorkoutProgress {
  total_reps: number
  completed_sets: number
  current_set_reps: number
}

export interface WorkoutFormState {
  pose_detected: boolean
  cue?: string
  joint_angle?: number
  symmetry_score?: number
}

export interface WorkoutSession {
  workout_id: string
  user_id: number
  plan: WorkoutPlanRequest
  started_at: string
  progress: WorkoutProgress
  form: WorkoutFormState
}

export interface EndWorkoutResponse {
  workout_id: string
  status: 'ended'
}

export interface WorkoutProgressEvent {
  type: 'workout_progress'
  progress: WorkoutProgress
  form: WorkoutFormState
}

export interface CoachFeedbackEvent {
  type: 'coach_feedback'
  event_type: string
  text: string
  audio_base64: string | null
}

export type WorkoutSocketEvent = WorkoutProgressEvent | CoachFeedbackEvent

export interface WebRTCOfferRequest {
  sdp: string
  type: 'offer'
}

export interface WebRTCAnswerResponse {
  sdp: string
  type: string
}

export interface DailyHistoryEntry {
  exercise: ExerciseName | string
  date: string
  reps: number
  sets: number
  time_seconds: number
}
