import {
  ArrowUpRight,
  Calendar,
  Dumbbell,
  Flame,
  Layers,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { WORKOUT_LIBRARIES, type LibraryCategory } from '../data/libraries'

type FilterKey = 'ALL' | LibraryCategory

const FILTERS: { key: FilterKey; label: string; icon: typeof Dumbbell }[] = [
  { key: 'ALL', label: 'ALL LIBRARIES', icon: ShieldCheck },
  { key: 'LOWER BODY', label: 'LOWER BODY', icon: Dumbbell },
  { key: 'UPPER BODY', label: 'UPPER BODY', icon: Flame },
  { key: 'CORE', label: 'CORE', icon: Target },
  { key: 'FULL BODY', label: 'FULL BODY', icon: Layers },
]

export function ExercisesPage() {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('ALL')

  const filtered = WORKOUT_LIBRARIES.filter((lib) =>
    activeFilter === 'ALL' ? true : lib.category === activeFilter,
  )

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-24 text-[#0B0B0C]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[rgba(11,11,12,0.14)] pb-10">
          <div>
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
              TRAINING LIBRARIES &amp; PLANNERS
            </p>
            <h1 className="font-block mt-3 text-[clamp(2.4rem,5.2vw,4.5rem)] leading-[0.92]">
              EXERCISE LIBRARIES.
            </h1>
            <p className="font-body-lg mt-4 max-w-2xl text-[#0B0B0C]/75">
              Choose a muscle-group or full-body library below to explore how the
              plan works, review your day-by-day schedule, and hit Start when
              you&apos;re ready to enter the Studio.
            </p>
          </div>
          <div className="rounded-2xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] px-5 py-3.5 text-right">
            <span className="font-mono-tabular block text-2xl font-bold text-[#0B0B0C]">
              {WORKOUT_LIBRARIES.length}
            </span>
            <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
              LIBRARIES
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-8 flex flex-wrap gap-2.5">
          {FILTERS.map(({ key, label, icon: Icon }) => {
            const active = activeFilter === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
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

        {/* Libraries Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((lib, idx) => (
            <Link
              key={lib.id}
              to={`/exercises/${lib.id}`}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] transition-all duration-300 hover:-translate-y-1 hover:border-[#C45B3B]"
            >
              <div>
                <div className="relative h-48 w-full overflow-hidden border-b border-[rgba(11,11,12,0.12)]">
                  <img
                    src={lib.image}
                    alt={lib.name}
                    className="daylight-photo h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="font-mono-tabular absolute top-3 left-3 rounded-full border border-[rgba(11,11,12,0.16)] bg-[#EEF1DA]/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B0B0C]">
                    {lib.category}
                  </span>
                  <span className="font-mono-tabular absolute top-3 right-3 rounded-full bg-[#0B0B0C]/90 px-2.5 py-1 text-[10px] font-bold text-[#EEF1DA]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="p-6">
                  <h2 className="font-block text-2xl leading-tight text-[#0B0B0C] group-hover:text-[#C45B3B]">
                    {lib.name}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0B0B0C]/75">
                    {lib.tagline}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {lib.targetMuscles.map((muscle) => (
                      <span
                        key={muscle}
                        className="rounded-full border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#0B0B0C]/70"
                      >
                        {muscle}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[rgba(11,11,12,0.1)] px-6 py-4">
                <div className="flex items-center gap-4 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.1em] text-[#0B0B0C]/65">
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell className="h-3.5 w-3.5 text-[#C45B3B]" />
                    {lib.exerciseIds.length} {lib.exerciseIds.length === 1 ? 'lift' : 'lifts'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#C45B3B]" />
                    {lib.daysPerWeek}d/wk
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B0B0C] group-hover:text-[#C45B3B]">
                  <span>View Plan</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
