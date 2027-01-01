import type { ExerciseName } from '../types/api'

/**
 * Maps exercise_catalog names (database/fitness.py) to the exact
 * detector names expected by POST /workouts (src/exercises.py).
 */
const CATALOG_TO_STUDIO_MAP: Record<string, ExerciseName> = {
  Squats: 'Squats',
  'Reverse lunges': 'Reverse lunges',
  'Romanian deadlifts': 'Romanian deadlifts',
  'Glute bridges': 'Glute bridges',
  'Calf raises': 'Calf raises',
  'Push-ups': 'Push-ups',
  'Dumbbell rows': 'Dumbbell rows',
  'Shoulder press': 'Shoulder Press',
  'Bicep curls': 'Biceps Curls (Dumbbell)',
  'Tricep extensions': 'Tricep extensions',
}

export function resolveStudioExercise(catalogName: string): ExerciseName | null {
  return CATALOG_TO_STUDIO_MAP[catalogName] ?? null
}

export function studioHrefFor(catalogName: string): string | null {
  const mapped = resolveStudioExercise(catalogName)
  return mapped ? `/studio?exercise=${encodeURIComponent(mapped)}` : null
}
