import type { ExerciseName } from '../types/api'

export interface MovementSpec {
  id: string
  name: ExerciseName
  index: string
  discipline: string
  tagline: string
  biomechanics: string
  landmarks: string
  targetAngle: string
  image: string
  focalPoint: string
}

export const MOVEMENTS: MovementSpec[] = [
  {
    id: 'squats',
    name: 'Squats',
    index: '01',
    discipline: 'LOWER BODY POWER',
    tagline: 'HIP CREASE BELOW PARALLEL. SPINE LOCKED UNDER HEAVY IRON.',
    biomechanics:
      'Verifies full competition depth on every descent—no half reps, no lumbar collapse.',
    landmarks: 'DEPTH · KNEE TRACK · TORSO',
    targetAngle: '≤ 92° FULL DEPTH',
    image: '/media/squat.jpg',
    focalPoint: 'center 35%',
  },
  {
    id: 'pushups',
    name: 'Push-ups',
    index: '02',
    discipline: 'HORIZONTAL PRESS',
    tagline: 'RIGID PLANK FROM CROWN TO HEEL. FULL CHEST-TO-FLOOR DRIVE.',
    biomechanics:
      'Enforces strict torso tension and clean elbow lockout so every rep earns its count.',
    landmarks: 'PLANK LINE · ELBOW PATH',
    targetAngle: '≤ 85° BOTTOM DEPTH',
    image: '/media/pushup.jpg',
    focalPoint: 'center 45%',
  },
  {
    id: 'curls',
    name: 'Biceps Curls (Dumbbell)',
    index: '03',
    discipline: 'STRICT ISOLATION',
    tagline: 'PINNED ELBOWS. ZERO MOMENTUM. PURE ECCENTRIC CONTROL.',
    biomechanics:
      'Eliminates shoulder swing and torso heave, keeping raw tension locked on the arm.',
    landmarks: 'HUMERUS LOCK · FULL ARC',
    targetAngle: '35° – 160° STRICT ARC',
    image: '/media/curl.jpg',
    focalPoint: 'center 30%',
  },
  {
    id: 'press',
    name: 'Shoulder Press',
    index: '04',
    discipline: 'OVERHEAD STRENGTH',
    tagline: 'BRACED CORE. VERTICAL BAR PATH. DOMINANT OVERHEAD LOCKOUT.',
    biomechanics:
      'Guards against lower-back hyperextension while confirming balanced bilateral drive.',
    landmarks: 'STACKED RIBS · LOCKOUT',
    targetAngle: '≥ 168° OVERHEAD LOCK',
    image: '/media/press.jpg',
    focalPoint: 'center 25%',
  },
  {
    id: 'lunges',
    name: 'Lunges',
    index: '05',
    discipline: 'UNILATERAL DRIVE',
    tagline: 'NINETY-NINETY SPLIT. BALANCED POWER ON EVERY SINGLE STRIDE.',
    biomechanics:
      'Keeps knee tracking true over midfoot and pelvis square through heavy split stances.',
    landmarks: 'SPLIT DEPTH · PELVIS LEVEL',
    targetAngle: '90° / 90° CLEAN SPLIT',
    image: '/media/lunges.jpg',
    focalPoint: 'center 40%',
  },
  {
    id: 'pullups',
    name: 'Pull-ups',
    index: '06',
    discipline: 'VERTICAL PULL',
    tagline: 'DEAD HANG TO CHIN OVER BAR. NO KIPPING. NO SHORTCUTS.',
    biomechanics:
      'Requires full arm extension at the bottom and clean chin clearance at the peak.',
    landmarks: 'DEAD HANG · PEAK PULL',
    targetAngle: '≤ 60° CHIN CLEAR',
    image: '/media/pullup.jpg',
    focalPoint: 'center 25%',
  },
  {
    id: 'jumps',
    name: 'Vertical Jumps',
    index: '07',
    discipline: 'EXPLOSIVE OUTPUT',
    tagline: 'VIOLENT TRIPLE EXTENSION. QUIET, CONTROLLED ATHLETIC LANDING.',
    biomechanics:
      'Captures peak vertical displacement and landing knee absorption under fatigue.',
    landmarks: 'TAKEOFF · PEAK FLIGHT',
    targetAngle: 'MAX VERTICAL DRIVE',
    image: '/media/jump.jpg',
    focalPoint: 'center 35%',
  },
]
