import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  Dumbbell,
  Play,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { WaterLink } from '../components/WaterButton'
import { getLibraryById } from '../data/libraries'
import { resolveStudioExercise } from '../utils/exerciseMap'

export function LibraryDetailPage() {
  const { libraryId } = useParams<{ libraryId: string }>()
  const library = getLibraryById(libraryId)
  const [activeDayIdx, setActiveDayIdx] = useState(0)

  if (!library) {
    return (
      <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-20 text-[#0B0B0C]">
        <div className="mx-auto max-w-xl px-6 text-center">
          <div className="rounded-[2rem] border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] p-10">
            <h1 className="font-block text-3xl">LIBRARY NOT FOUND.</h1>
            <p className="mt-3 text-sm text-[#0B0B0C]/70">
              That workout library doesn&apos;t exist. Head back to browse all 10 plans.
            </p>
            <Link
              to="/exercises"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA] hover:bg-[#C45B3B]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Libraries</span>
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const activeDay = library.planner[activeDayIdx] ?? library.planner[0]
  const firstStartable = activeDay.exercises.find((ex) => resolveStudioExercise(ex.catalogName))

  function buildStartUrl(catalogName: string, sets: number, reps: number): string | null {
    const mapped = resolveStudioExercise(catalogName)
    if (!mapped) return null
    return `/studio?exercise=${encodeURIComponent(mapped)}&sets=${sets}&reps=${reps}`
  }

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-24 text-[#0B0B0C]">
      <div className="mx-auto max-w-[1360px] px-6 md:px-12">
        {/* Back Link */}
        <Link
          to="/exercises"
          className="inline-flex items-center gap-2 font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#0B0B0C]/65 transition-colors hover:text-[#C45B3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>All Exercise Libraries</span>
        </Link>

        {/* Plan Overview Hero */}
        <section className="mt-6 grid grid-cols-1 overflow-hidden rounded-[2rem] border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] lg:grid-cols-12">
          <div className="relative h-64 lg:col-span-5 lg:h-auto">
            <img
              src={library.image}
              alt={library.name}
              className="daylight-photo h-full w-full object-cover"
            />
            <span className="font-mono-tabular absolute top-4 left-4 rounded-full border border-[rgba(11,11,12,0.16)] bg-[#EEF1DA]/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B0B0C]">
              {library.category}
            </span>
          </div>

          <div className="flex flex-col justify-between p-7 md:p-10 lg:col-span-7">
            <div>
              <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
                TRAINING LIBRARY PLAN
              </p>
              <h1 className="font-block mt-2 text-[clamp(2rem,4.4vw,3.5rem)] leading-[0.94]">
                {library.name}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[#0B0B0C]/75 md:text-base">
                {library.overview}
              </p>

              {/* Target Muscles */}
              <div className="mt-5 flex flex-wrap gap-2">
                {library.targetMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    className="rounded-full border border-[rgba(11,11,12,0.14)] bg-[#EEF1DA] px-3 py-1 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B0B0C]/80"
                  >
                    {muscle}
                  </span>
                ))}
              </div>
            </div>

            {/* Key Stats Row */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[rgba(11,11,12,0.12)] pt-6">
              <div>
                <span className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                  <Calendar className="h-3.5 w-3.5 text-[#C45B3B]" />
                  Schedule
                </span>
                <p className="font-mono-tabular mt-1 text-lg font-bold">
                  {library.daysPerWeek} days / wk
                </p>
              </div>
              <div>
                <span className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                  <Clock className="h-3.5 w-3.5 text-[#C45B3B]" />
                  Duration
                </span>
                <p className="font-mono-tabular mt-1 text-lg font-bold">
                  {library.durationWeeks} weeks
                </p>
              </div>
              <div>
                <span className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                  <Dumbbell className="h-3.5 w-3.5 text-[#C45B3B]" />
                  Equipment
                </span>
                <p className="mt-1 text-sm font-bold leading-tight">
                  {library.equipment.join(', ')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Day-by-Day Planner */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
                <Target className="h-4 w-4" />
                Day-by-Day Planner
              </p>
              <h2 className="font-block mt-1 text-2xl md:text-3xl">
                SELECT A DAY TO START.
              </h2>
            </div>

            {firstStartable && (
              <WaterLink
                to={buildStartUrl(firstStartable.catalogName, firstStartable.sets, firstStartable.reps)!}
                waterColor="#C45B3B"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start Day {activeDay.day}</span>
              </WaterLink>
            )}
          </div>

          {/* Day Selector Pills */}
          <div className="mt-6 flex flex-wrap gap-2.5">
            {library.planner.map((day, idx) => {
              const active = idx === activeDayIdx
              return (
                <button
                  key={day.day}
                  type="button"
                  onClick={() => setActiveDayIdx(idx)}
                  className={`rounded-2xl border px-5 py-3 text-left transition-colors ${
                    active
                      ? 'border-[#0B0B0C] bg-[#0B0B0C] text-[#EEF1DA]'
                      : 'border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] text-[#0B0B0C] hover:border-[#C45B3B]'
                  }`}
                >
                  <span
                    className={`block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.18em] ${
                      active ? 'text-[#C45B3B]' : 'text-[#0B0B0C]/55'
                    }`}
                  >
                    Day {String(day.day).padStart(2, '0')}
                  </span>
                  <span className="mt-0.5 block text-xs font-extrabold uppercase tracking-[0.1em]">
                    {day.title}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Selected Day Schedule Card */}
          <div className="mt-6 rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(11,11,12,0.12)] pb-5">
              <div>
                <h3 className="font-block text-2xl">
                  Day {activeDay.day}: {activeDay.title}
                </h3>
                <p className="mt-1 text-sm text-[#0B0B0C]/65">{activeDay.focus}</p>
              </div>
              <span className="font-mono-tabular rounded-full border border-[rgba(11,11,12,0.14)] bg-[#EEF1DA] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/75">
                {activeDay.isRest
                  ? 'Recovery Day'
                  : `${activeDay.exercises.length} exercise${activeDay.exercises.length === 1 ? '' : 's'}`}
              </span>
            </div>

            {activeDay.isRest ? (
              <div className="py-10 text-center">
                <p className="font-block text-xl text-[#5E7258]">REST &amp; RECOVER.</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#0B0B0C]/70">
                  Take light walks, stretch, and hydrate so you come back stronger for
                  the next session.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {activeDay.exercises.map((ex, idx) => {
                  const startUrl = buildStartUrl(ex.catalogName, ex.sets, ex.reps)
                  return (
                    <div
                      key={`${ex.id}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/75 px-5 py-4"
                    >
                      <div className="flex items-start gap-4">
                        <span className="font-mono-tabular mt-0.5 rounded-lg bg-[#0B0B0C] px-2.5 py-1 text-xs font-bold text-[#EEF1DA]">
                          {ex.id}
                        </span>
                        <div>
                          <p className="font-block text-lg leading-tight">
                            {ex.catalogName}
                          </p>
                          <p className="mt-1 font-mono-tabular text-xs font-bold text-[#C45B3B]">
                            {ex.sets} sets × {ex.reps} {ex.catalogName === 'Plank' ? 'sec' : 'reps'} · Rest {ex.rest}
                          </p>
                          <p className="mt-1 text-xs text-[#0B0B0C]/70">{ex.note}</p>
                        </div>
                      </div>

                      {startUrl ? (
                        <Link
                          to={startUrl}
                          className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#EEF1DA] transition-colors hover:bg-[#C45B3B]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Start</span>
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </Link>
                      ) : (
                        <span className="rounded-full border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] px-4 py-2 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                          Detector Coming Soon
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
