import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Layers,
  RefreshCw,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { WaterLink } from '../components/WaterButton'
import { ApiError, apiClient } from '../services/apiClient'
import type {
  CatalogExercise,
  DailyHistoryEntry,
  RecommendationsResponse,
  SessionResponse,
  TodaysWorkoutResponse,
} from '../types/api'
import { studioHrefFor } from '../utils/exerciseMap'

function ExerciseActionLink({ name, compact = false }: { name: string; compact?: boolean }) {
  const href = studioHrefFor(name)
  if (!href) {
    return (
      <span className="inline-flex items-center rounded-full border border-[rgba(11,11,12,0.16)] bg-[#EEF1DA] px-3 py-1.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] text-[#0B0B0C]/55">
        Coming Soon
      </span>
    )
  }
  return (
    <Link
      to={href}
      className={`inline-flex items-center gap-1.5 rounded-full bg-[#0B0B0C] font-extrabold uppercase tracking-[0.14em] text-[#EEF1DA] transition-colors hover:bg-[#C45B3B] ${
        compact ? 'px-3.5 py-1.5 text-[10px]' : 'px-4 py-2 text-[10px]'
      }`}
    >
      <span>Train</span>
      <ArrowUpRight className="h-3 w-3" strokeWidth={2.2} />
    </Link>
  )
}

function formatTag(value: string): string {
  return value.replace(/_/g, ' ')
}

function ExerciseMeta({ exercise }: { exercise: CatalogExercise }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {exercise.muscle_groups.map((mg) => (
        <span
          key={mg}
          className="rounded-full border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#0B0B0C]/70"
        >
          {formatTag(mg)}
        </span>
      ))}
      <span className="rounded-full border border-[#5E7258]/30 bg-[#DCE4D3]/60 px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#283B24]">
        {exercise.difficulty}
      </span>
      {exercise.equipment_required.length > 0 && (
        <span className="rounded-full border border-[#C45B3B]/30 bg-[#F3DCD6]/60 px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#7A2312]">
          {exercise.equipment_required.map(formatTag).join(', ')}
        </span>
      )}
    </div>
  )
}

export function DashboardPage() {
  const [session, setSession] = useState<SessionResponse | null>(() =>
    apiClient.getStoredSession(),
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [needsProfile, setNeedsProfile] = useState(false)
  const [actingSlot, setActingSlot] = useState<number | null>(null)

  const [history, setHistory] = useState<DailyHistoryEntry[]>([])
  const [recommendations, setRecommendations] = useState<RecommendationsResponse | null>(null)
  const [todaysWorkout, setTodaysWorkout] = useState<TodaysWorkoutResponse | null>(null)

  useEffect(() => {
    const syncAuth = () => setSession(apiClient.getStoredSession())
    window.addEventListener('spotter:auth-changed', syncAuth)
    return () => window.removeEventListener('spotter:auth-changed', syncAuth)
  }, [])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError(null)
    setNeedsProfile(false)

    const [histRes, recRes, todayRes] = await Promise.allSettled([
      apiClient.getWorkoutHistory(),
      apiClient.getRecommendations(),
      apiClient.getTodaysWorkout(),
    ])

    let unauthorized = false

    if (histRes.status === 'fulfilled') {
      setHistory(histRes.value)
    } else if (histRes.reason instanceof ApiError && histRes.reason.status === 401) {
      unauthorized = true
    } else {
      setError('Could not load workout history.')
    }

    if (recRes.status === 'fulfilled') {
      setRecommendations(recRes.value)
    } else if (recRes.reason instanceof ApiError && recRes.reason.status === 404) {
      setNeedsProfile(true)
      setRecommendations(null)
    } else if (recRes.reason instanceof ApiError && recRes.reason.status === 401) {
      unauthorized = true
    }

    if (todayRes.status === 'fulfilled') {
      setTodaysWorkout(todayRes.value)
    } else if (todayRes.reason instanceof ApiError && todayRes.reason.status === 401) {
      unauthorized = true
    }

    if (unauthorized) {
      setSession(null)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }
    void loadDashboard()
  }, [session, loadDashboard])

  async function handleSuggestionAction(slotIndex: number, action: 'complete' | 'dismiss') {
    setActingSlot(slotIndex)
    setError(null)
    setNotice(null)
    try {
      const updated = await apiClient.actOnRecommendation(slotIndex, { action })
      setRecommendations(updated)
      setNotice(
        action === 'complete'
          ? 'Marked complete and loaded your next suggestion.'
          : 'Swapped that slot with a fresh recommendation.',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update suggestion')
    } finally {
      setActingSlot(null)
    }
  }

  const stats = useMemo(() => {
    const uniqueDates = new Set<string>()
    let totalReps = 0
    let totalSets = 0
    let totalSeconds = 0

    for (const row of history) {
      uniqueDates.add(row.date)
      totalReps += row.reps
      totalSets += row.sets
      totalSeconds += row.time_seconds
    }

    return {
      totalReps,
      totalSets,
      totalMinutes: totalSeconds / 60,
      trainingDays: uniqueDates.size,
    }
  }, [history])

  const dailyTrend = useMemo(() => {
    const byDate = new Map<string, number>()
    for (const row of history) {
      byDate.set(row.date, (byDate.get(row.date) ?? 0) + row.reps)
    }
    const entries = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
    const maxVal = Math.max(1, ...entries.map(([, reps]) => reps))
    return entries.map(([date, reps]) => ({
      date,
      label: date.slice(5),
      reps,
      pct: Math.max(8, Math.round((reps / maxVal) * 100)),
    }))
  }, [history])

  const recentHistory = useMemo(() => history.slice(0, 5), [history])

  if (!session) {
    return (
      <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-20 text-[#0B0B0C]">
        <div className="mx-auto max-w-xl px-6 text-center">
          <div className="rounded-[2rem] border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] p-10">
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
              SIGN IN REQUIRED
            </p>
            <h1 className="font-block mt-3 text-3xl">YOUR DASHBOARD.</h1>
            <p className="mt-4 text-sm text-[#0B0B0C]/75">
              Sign in to view your performance, weekly recommendations, today&apos;s
              workout queue, and training history.
            </p>
            <Link
              to="/auth"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA] hover:bg-[#C45B3B]"
            >
              <span>GO TO SIGN IN</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-24 text-[#0B0B0C]">
      <div className="mx-auto max-w-[1400px] px-6 md:px-12">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[rgba(11,11,12,0.14)] pb-8">
          <div>
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
              ATHLETE HOME
            </p>
            <h1 className="font-block mt-2 text-[clamp(2.2rem,5vw,4rem)] leading-[0.94]">
              WELCOME BACK,{' '}
              <span className="text-[#C45B3B]">@{session.username}</span>
            </h1>
            <p className="mt-2 text-sm text-[#0B0B0C]/65">
              {recommendations?.date
                ? `Training overview for ${recommendations.date}`
                : 'Your performance, weekly plan, and recent sessions at a glance.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <WaterLink
              to="/exercises"
              waterColor="#C45B3B"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA]"
            >
              <span>BROWSE LIBRARIES</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
            </WaterLink>
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(11,11,12,0.2)] bg-[#F6F8EB] px-5 py-3 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0C] transition-colors hover:border-[#C45B3B]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} />
              <span>PROFILE</span>
            </Link>
          </div>
        </header>

        {error && (
          <div className="mt-6 rounded-2xl border border-[#C45B3B]/45 bg-[#F3DCD6] px-5 py-3.5 text-sm font-medium text-[#7A2312]">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-6 rounded-2xl border border-[#5E7258]/40 bg-[#DCE4D3] px-5 py-3.5 text-sm font-medium text-[#283B24]">
            {notice}
          </div>
        )}

        {loading ? (
          <p className="mt-16 text-center font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] opacity-60">
            Loading your dashboard...
          </p>
        ) : (
          <div className="mt-10 space-y-8">
            {/* Performance So Far KPI Strip */}
            <section aria-label="Performance summary">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                  <TrendingUp className="h-4 w-4" />
                  Performance So Far
                </span>
                <Link
                  to="/history"
                  className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/65 hover:text-[#C45B3B]"
                >
                  Full Training Log →
                </Link>
              </div>
              <div className="grid grid-cols-2 divide-y divide-[rgba(11,11,12,0.12)] overflow-hidden rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] md:grid-cols-4 md:divide-x md:divide-y-0">
                <div className="p-6 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
                      Total Reps
                    </span>
                    <Repeat className="h-4 w-4 text-[#C45B3B]" strokeWidth={2} />
                  </div>
                  <p className="font-mono-tabular mt-3 text-3xl font-bold md:text-4xl">
                    {stats.totalReps}
                  </p>
                </div>
                <div className="p-6 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
                      Sets Logged
                    </span>
                    <Layers className="h-4 w-4 text-[#5E7258]" strokeWidth={2} />
                  </div>
                  <p className="font-mono-tabular mt-3 text-3xl font-bold text-[#C45B3B] md:text-4xl">
                    {stats.totalSets}
                  </p>
                </div>
                <div className="p-6 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
                      Active Time
                    </span>
                    <Clock className="h-4 w-4 text-[#C45B3B]" strokeWidth={2} />
                  </div>
                  <p className="font-mono-tabular mt-3 text-3xl font-bold md:text-4xl">
                    {stats.totalMinutes.toFixed(1)}
                    <span className="ml-1 text-sm font-medium text-[#0B0B0C]/55">
                      min
                    </span>
                  </p>
                </div>
                <div className="p-6 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
                      Active Days
                    </span>
                    <Flame className="h-4 w-4 text-[#5E7258]" strokeWidth={2} />
                  </div>
                  <p className="font-mono-tabular mt-3 text-3xl font-bold md:text-4xl">
                    {stats.trainingDays}
                  </p>
                </div>
              </div>
            </section>

            {/* Profile Setup Callout when 404 */}
            {needsProfile && (
              <section className="rounded-3xl border border-[#C45B3B]/40 bg-[#F3DCD6]/55 p-7 md:flex md:items-center md:justify-between md:gap-6">
                <div>
                  <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                    ONE QUICK STEP
                  </p>
                  <h2 className="font-block mt-1 text-2xl">
                    SET UP YOUR FITNESS PROFILE.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-[#0B0B0C]/75">
                    Add your goals, schedule, equipment, and any restrictions to
                    unlock your personalized Weekly Mix, Daily Mix, and safety-filtered
                    suggestions.
                  </p>
                </div>
                <Link
                  to="/profile"
                  className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA] hover:bg-[#C45B3B] md:mt-0"
                >
                  <span>Complete Profile</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </section>
            )}

            {/* Main Grid: Weekly Mix & Today's Queue + Recent Volume */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Weekly Recommendations */}
              <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                    <Calendar className="h-4 w-4" />
                    Weekly Recommendations
                  </span>
                  {recommendations && (
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                      {recommendations.weekly_mix.length} picks this week
                    </span>
                  )}
                </div>

                {!recommendations || recommendations.weekly_mix.length === 0 ? (
                  <p className="mt-4 text-sm text-[#0B0B0C]/70">
                    {needsProfile
                      ? 'Save your fitness profile to generate your weekly mix.'
                      : 'No eligible exercises matched your current profile and restrictions.'}
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {recommendations.weekly_mix.map((ex, idx) => (
                      <div
                        key={ex.name}
                        className="flex flex-col justify-between rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/70 p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-block text-lg leading-tight">{ex.name}</p>
                            <span className="font-mono-tabular text-[11px] font-bold text-[#C45B3B]">
                              0{idx + 1}
                            </span>
                          </div>
                          <ExerciseMeta exercise={ex} />
                        </div>
                        <div className="mt-4 flex justify-end">
                          <ExerciseActionLink name={ex.name} compact />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Right Column: Today's Queue + 7-Day Volume */}
              <div className="space-y-6 lg:col-span-5">
                {/* Today's Scheduled Queue */}
                <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                      <CheckCircle2 className="h-4 w-4" />
                      Today&apos;s Queue
                    </span>
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/60">
                      {todaysWorkout
                        ? `${todaysWorkout.completed_count}/${todaysWorkout.total} done`
                        : '0/0 done'}
                    </span>
                  </div>

                  {!todaysWorkout || todaysWorkout.items.length === 0 ? (
                    <p className="mt-4 text-sm text-[#0B0B0C]/70">
                      No scheduled workouts for today yet. Pick an exercise from your
                      weekly or daily mix to jump right in.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {todaysWorkout.items.map((item) => (
                        <div
                          key={item.scheduled_id}
                          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                            item.completed
                              ? 'border-[#5E7258]/40 bg-[#DCE4D3]/60'
                              : 'border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/70'
                          }`}
                        >
                          <div>
                            <p className="font-grotesk-bold text-sm uppercase">
                              {item.exercise}
                            </p>
                            <p className="font-mono-tabular text-[11px] text-[#0B0B0C]/60">
                              {item.plan_name} · Day {item.day_number} · {item.sets}×
                              {item.reps}
                            </p>
                          </div>
                          {item.completed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#5E7258] px-3 py-1 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] text-[#EEF1DA]">
                              <Check className="h-3 w-3" /> Done
                            </span>
                          ) : (
                            <ExerciseActionLink name={item.exercise} compact />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recent Daily Volume Chart */}
                <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                    Recent Rep Volume
                  </span>
                  {dailyTrend.length === 0 ? (
                    <p className="mt-4 text-sm text-[#0B0B0C]/70">
                      Complete your first set in the Studio to start tracking volume.
                    </p>
                  ) : (
                    <div className="mt-5 flex h-32 items-end gap-2.5">
                      {dailyTrend.map((day) => (
                        <div
                          key={day.date}
                          className="flex flex-1 flex-col items-center gap-1.5"
                          title={`${day.date}: ${day.reps} reps`}
                        >
                          <span className="font-mono-tabular text-[10px] font-bold text-[#0B0B0C]/70">
                            {day.reps}
                          </span>
                          <div className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-[#E4E9CB]">
                            <div
                              className="w-full rounded-lg bg-[#C45B3B] transition-all duration-500"
                              style={{ height: `${day.pct}%` }}
                            />
                          </div>
                          <span className="font-mono-tabular text-[10px] text-[#0B0B0C]/55">
                            {day.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* Daily Mix & Rotating Suggestions */}
            {recommendations && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Daily Mix */}
                <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7 lg:col-span-6">
                  <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                    <Sparkles className="h-4 w-4" />
                    Today&apos;s Daily Mix
                  </span>
                  {recommendations.daily_mix.length === 0 ? (
                    <p className="mt-4 text-sm text-[#0B0B0C]/70">
                      No eligible exercises available for today&apos;s mix.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {recommendations.daily_mix.map((ex) => (
                        <div
                          key={ex.name}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/70 px-5 py-4"
                        >
                          <div>
                            <p className="font-block text-lg leading-tight">{ex.name}</p>
                            <ExerciseMeta exercise={ex} />
                          </div>
                          <ExerciseActionLink name={ex.name} />
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 3 Rotating Suggestions */}
                <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7 lg:col-span-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                      <RefreshCw className="h-4 w-4" />
                      Suggested Swaps
                    </span>
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                      3 stable slots
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {recommendations.suggestions.map((ex, slotIdx) => {
                      if (!ex) {
                        return (
                          <div
                            key={`empty-${slotIdx}`}
                            className="rounded-2xl border border-dashed border-[rgba(11,11,12,0.18)] bg-[#EEF1DA]/40 px-5 py-4 text-xs font-medium text-[#0B0B0C]/55"
                          >
                            Slot {slotIdx + 1}: All eligible suggestions explored for
                            today.
                          </div>
                        )
                      }
                      const busy = actingSlot === slotIdx
                      return (
                        <div
                          key={`${ex.name}-${slotIdx}`}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/70 px-5 py-4"
                        >
                          <div>
                            <p className="font-block text-lg leading-tight">{ex.name}</p>
                            <ExerciseMeta exercise={ex} />
                          </div>
                          <div className="flex items-center gap-2">
                            <ExerciseActionLink name={ex.name} compact />
                            <button
                              type="button"
                              disabled={busy}
                              title="Mark complete & replace slot"
                              onClick={() => handleSuggestionAction(slotIdx, 'complete')}
                              className="rounded-full border border-[#5E7258]/40 bg-[#DCE4D3] p-2 text-[#283B24] transition-opacity hover:opacity-80 disabled:opacity-40"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              title="Swap this suggestion"
                              onClick={() => handleSuggestionAction(slotIdx, 'dismiss')}
                              className="rounded-full border border-[#C45B3B]/40 bg-[#F3DCD6] p-2 text-[#7A2312] transition-opacity hover:opacity-80 disabled:opacity-40"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* Discovery Strip */}
            {recommendations && recommendations.discovery.length > 0 && (
              <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
                <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                  <Compass className="h-4 w-4" />
                  More Eligible Exercises ({recommendations.discovery.length})
                </span>
                <div className="mt-4 flex flex-wrap gap-2">
                  {recommendations.discovery.map((ex) => {
                    const href = studioHrefFor(ex.name)
                    return href ? (
                      <Link
                        key={ex.name}
                        to={href}
                        className="rounded-full border border-[rgba(11,11,12,0.16)] bg-[#EEF1DA] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0C] transition-colors hover:border-[#C45B3B] hover:text-[#C45B3B]"
                      >
                        {ex.name}
                      </Link>
                    ) : (
                      <span
                        key={ex.name}
                        className="rounded-full border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/60 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0C]/50"
                      >
                        {ex.name} · Soon
                      </span>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Recent Training History */}
            <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                  Recent History
                </span>
                <Link
                  to="/history"
                  className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/65 hover:text-[#C45B3B]"
                >
                  View All ({history.length}) →
                </Link>
              </div>

              {recentHistory.length === 0 ? (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-[rgba(11,11,12,0.16)] bg-[#EEF1DA]/50 p-6">
                  <p className="text-sm text-[#0B0B0C]/70">
                    No workouts logged yet. Start your first live session to build your
                    history.
                  </p>
                  <Link
                    to="/studio"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#EEF1DA] hover:bg-[#C45B3B]"
                  >
                    <span>Start Workout</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-[rgba(11,11,12,0.12)] font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/55">
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 pr-4">Exercise</th>
                        <th className="py-3 pr-4">Sets</th>
                        <th className="py-3 pr-4">Reps</th>
                        <th className="py-3">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(11,11,12,0.08)] text-sm">
                      {recentHistory.map((row, idx) => (
                        <tr key={`${row.date}-${row.exercise}-${idx}`}>
                          <td className="font-mono-tabular whitespace-nowrap py-3.5 pr-4 text-[#0B0B0C]/65">
                            {row.date}
                          </td>
                          <td className="font-grotesk-bold py-3.5 pr-4 uppercase">
                            {row.exercise}
                          </td>
                          <td className="font-mono-tabular py-3.5 pr-4 font-bold text-[#C45B3B]">
                            {row.sets}
                          </td>
                          <td className="font-mono-tabular py-3.5 pr-4 font-bold">
                            {row.reps}
                          </td>
                          <td className="font-mono-tabular py-3.5 text-[#0B0B0C]/65">
                            {row.time_seconds.toFixed(1)}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
