import { ArrowUpRight, Dumbbell, Flame, ShieldCheck, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { WaterLink } from '../components/WaterButton'
import { MOVEMENTS } from '../data/movements'
import { apiClient } from '../services/apiClient'
import type { ExerciseName } from '../types/api'

type CategoryKey = 'ALL' | 'LOWER BODY' | 'UPPER BODY' | 'EXPLOSIVE'

interface ExerciseCardMeta {
  category: Exclude<CategoryKey, 'ALL'>
  focus: string
  cue: string
  image: string
}

const EXERCISE_META: Record<ExerciseName, ExerciseCardMeta> = {
  Squats: {
    category: 'LOWER BODY',
    focus: 'Quads · Glutes · Core',
    cue: 'Hip crease below parallel, chest tall.',
    image: '/media/squat.jpg',
  },
  'Reverse lunges': {
    category: 'LOWER BODY',
    focus: 'Glutes · Balance · Quads',
    cue: 'Controlled step back, square hips.',
    image: '/media/lunges.jpg',
  },
  'Romanian deadlifts': {
    category: 'LOWER BODY',
    focus: 'Hamstrings · Posterior Chain',
    cue: 'Hinge hips back, maintain neutral spine.',
    image: '/media/spotter-session.jpg',
  },
  'Glute bridges': {
    category: 'LOWER BODY',
    focus: 'Glutes · Hip Drive',
    cue: 'Full hip lockout without lumbar arch.',
    image: '/media/squat.jpg',
  },
  'Calf raises': {
    category: 'LOWER BODY',
    focus: 'Calves · Ankle Stability',
    cue: 'Full stretch bottom, clean peak pause.',
    image: '/media/jump.jpg',
  },
  'Push-ups': {
    category: 'UPPER BODY',
    focus: 'Chest · Triceps · Core',
    cue: 'Rigid plank line, chest to floor.',
    image: '/media/pushup.jpg',
  },
  'Dumbbell rows': {
    category: 'UPPER BODY',
    focus: 'Lats · Mid-Back · Grip',
    cue: 'Drive elbow to hip, zero torso twist.',
    image: '/media/pullup.jpg',
  },
  'Shoulder Press': {
    category: 'UPPER BODY',
    focus: 'Delts · Triceps · Brace',
    cue: 'Ribs stacked, full overhead lockout.',
    image: '/media/press.jpg',
  },
  'Biceps Curls (Dumbbell)': {
    category: 'UPPER BODY',
    focus: 'Biceps · Forearms',
    cue: 'Pinned elbows, controlled eccentric.',
    image: '/media/curl.jpg',
  },
  'Tricep extensions': {
    category: 'UPPER BODY',
    focus: 'Triceps · Lockout',
    cue: 'Keep upper arms still through full arc.',
    image: '/media/press.jpg',
  },
  Lunges: {
    category: 'LOWER BODY',
    focus: 'Quads · Glutes · Stability',
    cue: 'Clean 90/90 split on every stride.',
    image: '/media/lunges.jpg',
  },
  'Pull-ups': {
    category: 'UPPER BODY',
    focus: 'Back · Biceps · Grip',
    cue: 'Dead hang to clean chin over bar.',
    image: '/media/pullup.jpg',
  },
  'Vertical Jumps': {
    category: 'EXPLOSIVE',
    focus: 'Power · Triple Extension',
    cue: 'Explosive takeoff, soft athletic landing.',
    image: '/media/jump.jpg',
  },
}

const CATEGORIES: { key: CategoryKey; label: string; icon: typeof Dumbbell }[] = [
  { key: 'ALL', label: 'ALL LIFTS', icon: ShieldCheck },
  { key: 'LOWER BODY', label: 'LOWER BODY', icon: Dumbbell },
  { key: 'UPPER BODY', label: 'UPPER BODY', icon: Flame },
  { key: 'EXPLOSIVE', label: 'EXPLOSIVE', icon: Zap },
]

export function ExercisesPage() {
  const [exercises, setExercises] = useState<ExerciseName[]>([])
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('ALL')

  useEffect(() => {
    apiClient
      .getExercises()
      .then((res) => setExercises(res.exercises))
      .catch(() => {
        setExercises(Object.keys(EXERCISE_META) as ExerciseName[])
      })
  }, [])

  const filtered = exercises.filter((name) => {
    if (activeCategory === 'ALL') return true
    return EXERCISE_META[name]?.category === activeCategory
  })

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-24 text-[#0B0B0C]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[rgba(11,11,12,0.14)] pb-10">
          <div>
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
              LIVE BACKEND CATALOG · GET /EXERCISES
            </p>
            <h1 className="font-block mt-3 text-[clamp(2.4rem,5.2vw,4.5rem)] leading-[0.92]">
              THE 13 DISCIPLINES.
            </h1>
            <p className="font-body-lg mt-4 max-w-2xl text-[#0B0B0C]/75">
              Every lift currently powered by the SPOTTER pose-detection backend.
              Pick a movement to launch directly into the AI Studio with verified
              rep counting and live voice coaching.
            </p>
          </div>
          <div className="rounded-2xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] px-5 py-3.5 text-right">
            <span className="font-mono-tabular block text-2xl font-bold text-[#0B0B0C]">
              {exercises.length || 13}
            </span>
            <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
              LIVE DETECTORS
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-8 flex flex-wrap gap-2.5">
          {CATEGORIES.map(({ key, label, icon: Icon }) => {
            const active = activeCategory === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveCategory(key)}
                className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.16em] transition-colors ${
                  active
                    ? 'border-[#0B0B0C] bg-[#0B0B0C] text-[#EEF1DA]'
                    : 'border-[rgba(11,11,12,0.18)] bg-[#F6F8EB] text-[#0B0B0C] hover:border-[#C45B3B]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Exercise Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((name, idx) => {
            const meta = EXERCISE_META[name] ?? {
              category: 'UPPER BODY' as const,
              focus: 'Strength & Form',
              cue: 'Maintain controlled tempo and clean range.',
              image: '/media/hero-gym.jpg',
            }
            const featuredSpec = MOVEMENTS.find((m) => m.name === name)
            return (
              <article
                key={name}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] transition-transform duration-300 hover:-translate-y-1"
              >
                <div>
                  <div className="relative h-48 w-full overflow-hidden border-b border-[rgba(11,11,12,0.12)]">
                    <img
                      src={meta.image}
                      alt={name}
                      className="daylight-photo h-full w-full object-cover"
                    />
                    <span className="font-mono-tabular absolute top-3 left-3 rounded-full border border-[rgba(11,11,12,0.16)] bg-[#EEF1DA]/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B0B0C]">
                      {meta.category}
                    </span>
                    <span className="font-mono-tabular absolute top-3 right-3 rounded-full bg-[#0B0B0C]/90 px-2.5 py-1 text-[10px] font-bold text-[#EEF1DA]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="p-6">
                    <h2 className="font-block text-2xl leading-tight text-[#0B0B0C]">
                      {name}
                    </h2>
                    <p className="font-mono-tabular mt-2 text-xs font-bold uppercase tracking-[0.14em] text-[#C45B3B]">
                      {featuredSpec?.targetAngle ?? meta.focus}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#0B0B0C]/75">
                      {featuredSpec?.biomechanics ?? meta.cue}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <WaterLink
                    to={`/studio?exercise=${encodeURIComponent(name)}`}
                    waterColor="#C45B3B"
                    className="flex w-full items-center justify-between rounded-full bg-[#0B0B0C] px-5 py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA]"
                  >
                    <span>TRAIN IN STUDIO</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </WaterLink>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </main>
  )
}
