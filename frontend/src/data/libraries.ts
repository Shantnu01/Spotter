export type LibraryCategory = 'LOWER BODY' | 'UPPER BODY' | 'CORE' | 'FULL BODY'

export interface PlannerExercise {
  id: string
  catalogName: string
  sets: number
  reps: number
  rest: string
  note: string
}

export interface PlannerDay {
  day: number
  title: string
  focus: string
  isRest?: boolean
  exercises: PlannerExercise[]
}

export interface WorkoutLibrary {
  id: string
  name: string
  category: LibraryCategory
  tagline: string
  overview: string
  targetMuscles: string[]
  equipment: string[]
  daysPerWeek: number
  durationWeeks: number
  difficulty: 'Beginner' | 'Intermediate' | 'All Levels'
  image: string
  exerciseIds: string[]
  planner: PlannerDay[]
}

/**
 * The 10 reusable workout libraries defined in plan_future.md,
 * built from the 12 core catalog exercises (01–12).
 */
export const WORKOUT_LIBRARIES: WorkoutLibrary[] = [
  {
    id: 'thigh-development',
    name: 'Thigh Development',
    category: 'LOWER BODY',
    tagline: 'Quad strength and hamstring depth across three foundational patterns.',
    overview:
      'Pairs knee-dominant squats and reverse lunges with hip-hinge Romanian deadlifts to build balanced thigh strength, joint stability, and full lower-body control.',
    targetMuscles: ['Quads', 'Hamstrings', 'Glutes'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Beginner',
    image: '/media/squat.jpg',
    exerciseIds: ['01', '02', '03'],
    planner: [
      {
        day: 1,
        title: 'Quad Foundation',
        focus: 'Depth & unilateral control',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 3, reps: 12, rest: '75s', note: 'Hip crease below parallel, chest tall.' },
          { id: '02', catalogName: 'Reverse lunges', sets: 3, reps: 10, rest: '60s', note: 'Control each step back, keep hips square.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 10, rest: '75s', note: 'Soft knees, hinge hips back with a flat back.' },
        ],
      },
      {
        day: 2,
        title: 'Active Recovery',
        focus: 'Mobility & blood flow',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Posterior Emphasis',
        focus: 'Hamstring tension & tempo',
        exercises: [
          { id: '03', catalogName: 'Romanian deadlifts', sets: 4, reps: 10, rest: '75s', note: 'Slow 3-second lowering phase.' },
          { id: '01', catalogName: 'Squats', sets: 3, reps: 12, rest: '75s', note: 'Pause briefly at bottom depth.' },
        ],
      },
      {
        day: 4,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 5,
        title: 'Volume Builder',
        focus: 'Balanced thigh endurance',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 4, reps: 10, rest: '60s', note: 'Consistent tempo across every rep.' },
          { id: '02', catalogName: 'Reverse lunges', sets: 3, reps: 12, rest: '60s', note: 'Drive through front heel to stand.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 12, rest: '60s', note: 'Squeeze glutes cleanly at the top.' },
        ],
      },
    ],
  },
  {
    id: 'glute-development',
    name: 'Glute Development',
    category: 'LOWER BODY',
    tagline: 'Targeted hip drive, lockout power, and posterior chain sculpting.',
    overview:
      'Combines full-depth squats, reverse lunges, Romanian deadlifts, and glute bridges so your glutes work through both stretched and fully locked-out positions.',
    targetMuscles: ['Glutes', 'Hamstrings', 'Quads'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Beginner',
    image: '/media/lunges.jpg',
    exerciseIds: ['01', '02', '03', '04'],
    planner: [
      {
        day: 1,
        title: 'Glute Power',
        focus: 'Heavy stretch & full lockout',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 3, reps: 12, rest: '75s', note: 'Widen stance slightly for glute drive.' },
          { id: '04', catalogName: 'Glute bridges', sets: 4, reps: 15, rest: '60s', note: 'Hold 1 second at full hip lockout.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 10, rest: '75s', note: 'Keep weight close to legs throughout.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Unilateral Sculpt',
        focus: 'Hip stability & symmetry',
        exercises: [
          { id: '02', catalogName: 'Reverse lunges', sets: 4, reps: 10, rest: '60s', note: 'Slight forward torso lean for glute bias.' },
          { id: '04', catalogName: 'Glute bridges', sets: 3, reps: 15, rest: '45s', note: 'Avoid arching the lower back.' },
        ],
      },
      {
        day: 4,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 5,
        title: 'Full Posterior Finish',
        focus: 'Metabolic volume',
        exercises: [
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 12, rest: '60s', note: 'Smooth hip hinge, zero lower-back rounding.' },
          { id: '02', catalogName: 'Reverse lunges', sets: 3, reps: 10, rest: '60s', note: 'Alternate legs with balanced pacing.' },
          { id: '04', catalogName: 'Glute bridges', sets: 3, reps: 20, rest: '45s', note: 'Squeeze hard at the top of every rep.' },
        ],
      },
    ],
  },
  {
    id: 'complete-legs',
    name: 'Complete Legs',
    category: 'LOWER BODY',
    tagline: 'Head-to-ankle lower-body plan covering all five leg movements.',
    overview:
      'Trains every major muscle below the waist—quads, glutes, hamstrings, and calves—in a structured weekly split that balances compound lifts with focused isolation.',
    targetMuscles: ['Quads', 'Glutes', 'Hamstrings', 'Calves'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 4,
    durationWeeks: 6,
    difficulty: 'All Levels',
    image: '/media/jump.jpg',
    exerciseIds: ['01', '02', '03', '04', '05'],
    planner: [
      {
        day: 1,
        title: 'Squat & Calves',
        focus: 'Knee-dominant strength',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 4, reps: 12, rest: '75s', note: 'Maintain upright torso and full depth.' },
          { id: '02', catalogName: 'Reverse lunges', sets: 3, reps: 10, rest: '60s', note: 'Keep front knee tracking over toes.' },
          { id: '05', catalogName: 'Calf raises', sets: 4, reps: 18, rest: '45s', note: 'Full rise onto toes with a pause.' },
        ],
      },
      {
        day: 2,
        title: 'Hinge & Glutes',
        focus: 'Posterior chain power',
        exercises: [
          { id: '03', catalogName: 'Romanian deadlifts', sets: 4, reps: 10, rest: '75s', note: 'Push hips back until hamstrings tighten.' },
          { id: '04', catalogName: 'Glute bridges', sets: 4, reps: 15, rest: '60s', note: 'Full hip extension on every rep.' },
          { id: '05', catalogName: 'Calf raises', sets: 3, reps: 15, rest: '45s', note: 'Slow lowering phase for control.' },
        ],
      },
      {
        day: 3,
        title: 'Rest Day',
        focus: 'Recovery & stretching',
        isRest: true,
        exercises: [],
      },
      {
        day: 4,
        title: 'Full Leg Conditioning',
        focus: 'All 5 movements in sequence',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 3, reps: 10, rest: '60s', note: 'Crisp, controlled form.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 10, rest: '60s', note: 'Maintain neutral spine.' },
          { id: '02', catalogName: 'Reverse lunges', sets: 3, reps: 10, rest: '60s', note: 'Steady balance through every rep.' },
          { id: '04', catalogName: 'Glute bridges', sets: 3, reps: 12, rest: '45s', note: 'Lock out hips completely.' },
          { id: '05', catalogName: 'Calf raises', sets: 3, reps: 20, rest: '45s', note: 'Drive high onto the balls of your feet.' },
        ],
      },
    ],
  },
  {
    id: 'chest',
    name: 'Chest',
    category: 'UPPER BODY',
    tagline: 'Focused pressing plan built on strict push-up volume and tempo.',
    overview:
      'Builds pectoral strength, triceps lockout, and core bracing using calibrated push-up progressions—emphasizing straight hip alignment and controlled depth.',
    targetMuscles: ['Chest', 'Triceps', 'Core'],
    equipment: ['Bodyweight'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Beginner',
    image: '/media/pushup.jpg',
    exerciseIds: ['06'],
    planner: [
      {
        day: 1,
        title: 'Strict Alignment',
        focus: 'Full range & body line',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 4, reps: 10, rest: '60s', note: 'Rigid plank line—no hip sag or pike.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Tempo Control',
        focus: 'Time under tension',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 12, rest: '75s', note: 'Lower for 3 seconds, press up crisply.' },
        ],
      },
      {
        day: 4,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 5,
        title: 'Endurance Sets',
        focus: 'Work capacity',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 5, reps: 10, rest: '60s', note: 'Keep elbows angled ~45° from torso.' },
        ],
      },
    ],
  },
  {
    id: 'back',
    name: 'Back',
    category: 'UPPER BODY',
    tagline: 'Pulling strength and posture built with rows and hip hinges.',
    overview:
      'Strengthens lats, mid-back, and spinal erectors by pairing heavy dumbbell rows with Romanian deadlifts for resilient posture and pulling power.',
    targetMuscles: ['Back', 'Biceps', 'Hamstrings'],
    equipment: ['Dumbbells'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Beginner',
    image: '/media/pullup.jpg',
    exerciseIds: ['03', '07'],
    planner: [
      {
        day: 1,
        title: 'Pull & Hinge',
        focus: 'Strength baseline',
        exercises: [
          { id: '07', catalogName: 'Dumbbell rows', sets: 4, reps: 10, rest: '60s', note: 'Pull dumbbell cleanly toward your hip.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 10, rest: '75s', note: 'Keep shoulders packed and spine neutral.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Posture Focus',
        focus: 'Higher rep control',
        exercises: [
          { id: '07', catalogName: 'Dumbbell rows', sets: 3, reps: 12, rest: '60s', note: 'Pause briefly at the top of each row.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 12, rest: '60s', note: 'Smooth eccentric, strong hip drive.' },
        ],
      },
    ],
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    category: 'UPPER BODY',
    tagline: 'Overhead strength and pressing stability for resilient delts.',
    overview:
      'Pairs horizontal pressing (push-ups) with vertical overhead pressing to develop front and side delts while teaching rib-stacking and core bracing.',
    targetMuscles: ['Shoulders', 'Triceps', 'Chest'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Intermediate',
    image: '/media/press.jpg',
    exerciseIds: ['06', '08'],
    planner: [
      {
        day: 1,
        title: 'Overhead Focus',
        focus: 'Strict vertical pressing',
        exercises: [
          { id: '08', catalogName: 'Shoulder press', sets: 4, reps: 10, rest: '75s', note: 'Brace core—avoid excessive lower-back arch.' },
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 12, rest: '60s', note: 'Full lockout at the top of every rep.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Press Endurance',
        focus: 'Volume & stability',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 15, rest: '60s', note: 'Keep shoulder blades controlled.' },
          { id: '08', catalogName: 'Shoulder press', sets: 3, reps: 12, rest: '75s', note: 'Press evenly through both arms.' },
        ],
      },
    ],
  },
  {
    id: 'arms',
    name: 'Arms',
    category: 'UPPER BODY',
    tagline: 'Complete biceps and triceps plan blending compounds and isolation.',
    overview:
      'Starts with compound push-ups and dumbbell rows to load the arms heavily, then finishes with strict bicep curls and tricep extensions.',
    targetMuscles: ['Biceps', 'Triceps', 'Forearms'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Beginner',
    image: '/media/curl.jpg',
    exerciseIds: ['06', '07', '09', '10'],
    planner: [
      {
        day: 1,
        title: 'Compound + Isolation',
        focus: 'Full arm activation',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 12, rest: '60s', note: 'Controlled elbows close to torso.' },
          { id: '07', catalogName: 'Dumbbell rows', sets: 3, reps: 10, rest: '60s', note: 'Pull high without torso twist.' },
          { id: '09', catalogName: 'Bicep curls', sets: 3, reps: 12, rest: '45s', note: 'Keep elbows pinned—no swinging.' },
          { id: '10', catalogName: 'Tricep extensions', sets: 3, reps: 12, rest: '45s', note: 'Lock upper arms steady.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Isolation Pump',
        focus: 'Controlled reps & form',
        exercises: [
          { id: '09', catalogName: 'Bicep curls', sets: 4, reps: 12, rest: '45s', note: 'Full range of motion every curl.' },
          { id: '10', catalogName: 'Tricep extensions', sets: 4, reps: 12, rest: '45s', note: 'Prevent elbows from flaring outward.' },
        ],
      },
    ],
  },
  {
    id: 'abs-core',
    name: 'Abs & Core',
    category: 'CORE',
    tagline: 'Anti-extension bracing and controlled abdominal conditioning.',
    overview:
      'Builds trunk stability and core endurance with isometric planks and controlled crunches. Live camera detectors for these two core movements are coming soon.',
    targetMuscles: ['Core', 'Abs'],
    equipment: ['Bodyweight'],
    daysPerWeek: 3,
    durationWeeks: 4,
    difficulty: 'Beginner',
    image: '/media/spotter-session.jpg',
    exerciseIds: ['11', '12'],
    planner: [
      {
        day: 1,
        title: 'Core Brace',
        focus: 'Stability & endurance',
        exercises: [
          { id: '11', catalogName: 'Plank', sets: 3, reps: 45, rest: '45s', note: 'Seconds hold—straight line from head to heel.' },
          { id: '12', catalogName: 'Crunches', sets: 3, reps: 15, rest: '45s', note: 'Lift shoulders smoothly without neck strain.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Core Volume',
        focus: 'Control under fatigue',
        exercises: [
          { id: '11', catalogName: 'Plank', sets: 4, reps: 45, rest: '45s', note: 'Keep glutes and abs engaged.' },
          { id: '12', catalogName: 'Crunches', sets: 3, reps: 20, rest: '45s', note: 'Exhale gently at the top.' },
        ],
      },
    ],
  },
  {
    id: 'upper-body',
    name: 'Upper Body',
    category: 'UPPER BODY',
    tagline: 'Balanced push, pull, shoulder, and arm training across five lifts.',
    overview:
      'Covers every upper-body movement pattern—horizontal push, row, overhead press, curls, and tricep extensions—in a clean weekly rotation.',
    targetMuscles: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 4,
    durationWeeks: 6,
    difficulty: 'Intermediate',
    image: '/media/studio-interior.jpg',
    exerciseIds: ['06', '07', '08', '09', '10'],
    planner: [
      {
        day: 1,
        title: 'Push & Shoulders',
        focus: 'Chest, delts & triceps',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 4, reps: 12, rest: '60s', note: 'Keep hips level throughout.' },
          { id: '08', catalogName: 'Shoulder press', sets: 3, reps: 10, rest: '75s', note: 'Core tight, zero back arch.' },
          { id: '10', catalogName: 'Tricep extensions', sets: 3, reps: 12, rest: '45s', note: 'Elbows tucked steady.' },
        ],
      },
      {
        day: 2,
        title: 'Pull & Biceps',
        focus: 'Back & arm flexors',
        exercises: [
          { id: '07', catalogName: 'Dumbbell rows', sets: 4, reps: 10, rest: '60s', note: 'Pull dumbbell toward hip.' },
          { id: '09', catalogName: 'Bicep curls', sets: 3, reps: 12, rest: '45s', note: 'Pinned elbows, controlled descent.' },
        ],
      },
      {
        day: 3,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 4,
        title: 'Complete Upper',
        focus: 'All 5 movements',
        exercises: [
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 12, rest: '60s', note: 'Crisp full depth.' },
          { id: '07', catalogName: 'Dumbbell rows', sets: 3, reps: 10, rest: '60s', note: 'Strong upper-back squeeze.' },
          { id: '08', catalogName: 'Shoulder press', sets: 3, reps: 10, rest: '60s', note: 'Vertical lockout.' },
          { id: '09', catalogName: 'Bicep curls', sets: 2, reps: 12, rest: '45s', note: 'Strict form.' },
          { id: '10', catalogName: 'Tricep extensions', sets: 2, reps: 12, rest: '45s', note: 'Steady upper arms.' },
        ],
      },
    ],
  },
  {
    id: 'full-body',
    name: 'Full Body',
    category: 'FULL BODY',
    tagline: 'Efficient total-body strength covering legs, push, pull, and core.',
    overview:
      'Brings together six compound movements across the whole body—ideal for busy schedules that want balanced strength, conditioning, and consistent progression.',
    targetMuscles: ['Quads', 'Hamstrings', 'Chest', 'Back', 'Shoulders', 'Core'],
    equipment: ['Bodyweight', 'Dumbbells'],
    daysPerWeek: 3,
    durationWeeks: 6,
    difficulty: 'All Levels',
    image: '/media/hero-gym.jpg',
    exerciseIds: ['01', '03', '06', '07', '08', '11'],
    planner: [
      {
        day: 1,
        title: 'Total Strength A',
        focus: 'Squat, push & row',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 3, reps: 12, rest: '60s', note: 'Full depth, strong drive.' },
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 10, rest: '60s', note: 'Clean rigid torso.' },
          { id: '07', catalogName: 'Dumbbell rows', sets: 3, reps: 10, rest: '60s', note: 'Full pull to hip.' },
          { id: '11', catalogName: 'Plank', sets: 3, reps: 45, rest: '45s', note: 'Seconds hold—core braced.' },
        ],
      },
      {
        day: 2,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 3,
        title: 'Total Strength B',
        focus: 'Hinge, overhead & push',
        exercises: [
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 10, rest: '75s', note: 'Flat back, hinge hips.' },
          { id: '08', catalogName: 'Shoulder press', sets: 3, reps: 10, rest: '60s', note: 'Brace abs overhead.' },
          { id: '06', catalogName: 'Push-ups', sets: 3, reps: 12, rest: '60s', note: 'Steady tempo.' },
        ],
      },
      {
        day: 4,
        title: 'Rest Day',
        focus: 'Recovery',
        isRest: true,
        exercises: [],
      },
      {
        day: 5,
        title: 'Total Strength C',
        focus: 'Complete athletic session',
        exercises: [
          { id: '01', catalogName: 'Squats', sets: 3, reps: 12, rest: '60s', note: 'Crisp depth.' },
          { id: '03', catalogName: 'Romanian deadlifts', sets: 3, reps: 10, rest: '60s', note: 'Hamstring stretch.' },
          { id: '07', catalogName: 'Dumbbell rows', sets: 3, reps: 10, rest: '60s', note: 'Balanced pull.' },
          { id: '08', catalogName: 'Shoulder press', sets: 3, reps: 10, rest: '60s', note: 'Strict press.' },
        ],
      },
    ],
  },
]

export function getLibraryById(id: string | undefined): WorkoutLibrary | undefined {
  return WORKOUT_LIBRARIES.find((lib) => lib.id === id)
}
