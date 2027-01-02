import {
  ArrowUpRight,
  Check,
  Dumbbell,
  LogOut,
  Save,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { WaterFillLayer, WaterLink } from '../components/WaterButton'
import { ApiError, apiClient } from '../services/apiClient'
import type {
  CatalogExercise,
  RecommendationsResponse,
  SessionResponse,
  TodaysWorkoutResponse,
} from '../types/api'
import { studioHrefFor } from '../utils/exerciseMap'

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

export function ProfilePage() {
  const navigate = useNavigate()
  const [session, setSession] = useState<SessionResponse | null>(() =>
    apiClient.getStoredSession(),
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hasProfile, setHasProfile] = useState(false)

  // Editable Fitness Profile fields matching schemas/fitness.py
  const [goalsInput, setGoalsInput] = useState('strength')
  const [daysPerWeek, setDaysPerWeek] = useState(4)
  const [minutesPerSession, setMinutesPerSession] = useState(45)
  const [equipmentInput, setEquipmentInput] = useState('dumbbells, barbell, pull-up bar')
  const [restrictionsInput, setRestrictionsInput] = useState('')

  // Live data from backend
  const [eligible, setEligible] = useState<CatalogExercise[]>([])
  const [recommendations, setRecommendations] = useState<RecommendationsResponse | null>(null)
  const [todaysWorkout, setTodaysWorkout] = useState<TodaysWorkoutResponse | null>(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const profile = await apiClient.getProfile()
      setHasProfile(true)
      setGoalsInput((profile.goals ?? []).join(', '))
      setDaysPerWeek(Number(profile.days_per_week ?? 4))
      setMinutesPerSession(Number(profile.minutes_per_session ?? 45))
      setEquipmentInput((profile.equipment ?? []).join(', '))
      setRestrictionsInput((profile.restrictions ?? []).join(', '))

      const [eligRes, recRes, todayRes] = await Promise.allSettled([
        apiClient.getEligibleExercises(),
        apiClient.getRecommendations(),
        apiClient.getTodaysWorkout(),
      ])

      if (eligRes.status === 'fulfilled') {
        setEligible(eligRes.value.exercises ?? [])
      }
      if (recRes.status === 'fulfilled') {
        setRecommendations(recRes.value)
      }
      if (todayRes.status === 'fulfilled') {
        setTodaysWorkout(todayRes.value)
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setHasProfile(false)
      } else if (err instanceof ApiError && err.status === 401) {
        setSession(null)
      } else {
        setError('Unable to load your profile right now. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }
    void loadAll()
  }, [session, loadAll])

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const goals = splitCsv(goalsInput)
    if (goals.length === 0) {
      setError('Please enter at least one fitness goal.')
      return
    }
    setSaving(true)
    try {
      await apiClient.updateProfile({
        goals,
        days_per_week: Math.max(1, Math.min(7, Number(daysPerWeek))),
        minutes_per_session: Math.max(10, Math.min(180, Number(minutesPerSession))),
        equipment: splitCsv(equipmentInput),
        restrictions: splitCsv(restrictionsInput),
      })
      setNotice('Fitness profile saved.')
      await loadAll()
    } catch {
      setError('Could not save your profile. Please check your entries and try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleRecAction(slotIndex: number, action: 'complete' | 'dismiss') {
    setError(null)
    try {
      const updated = await apiClient.actOnRecommendation(slotIndex, { action })
      setRecommendations(updated)
      setNotice(
        action === 'complete'
          ? 'Marked recommendation completed.'
          : 'Replaced recommendation suggestion.',
      )
    } catch {
      setError('Could not update that suggestion right now. Please try again.')
    }
  }

  async function handleLogout() {
    await apiClient.logout().catch(() => undefined)
    setSession(null)
    navigate('/auth')
  }

  if (!session) {
    return (
      <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-20 text-[#0B0B0C]">
        <div className="mx-auto max-w-xl px-6 text-center">
          <div className="rounded-[2rem] border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] p-10">
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
              SIGN IN REQUIRED
            </p>
            <h1 className="font-block mt-3 text-3xl">ATHLETE PROFILE.</h1>
            <p className="mt-4 text-sm text-[#0B0B0C]/75">
              Sign in to view and update your fitness profile, eligible exercises,
              and personalized workout recommendations.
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
      <div className="mx-auto max-w-[1360px] px-6 md:px-12">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[rgba(11,11,12,0.14)] pb-8">
          <div>
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
              ATHLETE PROFILE
            </p>
            <h1 className="font-block mt-3 flex flex-wrap items-center gap-3 text-[clamp(2.2rem,5vw,4rem)] leading-[0.94]">
              <span>@{session.username}</span>
            </h1>
            <p className="mt-2 font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
              ATHLETE ID #{session.user_id}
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
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(11,11,12,0.22)] bg-[#F6F8EB] px-5 py-3 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0C] hover:border-[#C45B3B]"
            >
              <LogOut className="h-4 w-4" strokeWidth={2} />
              <span>SIGN OUT</span>
            </button>
          </div>
        </div>

        {loading ? (
          <p className="mt-12 text-center font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] opacity-60">
            Loading your profile...
          </p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Fitness Profile Form */}
            <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7 md:p-8 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                  {hasProfile ? 'SAVED FITNESS PROFILE' : 'SETUP YOUR PROFILE'}
                </span>
                <UserCheck className="h-4 w-4 text-[#5E7258]" />
              </div>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="profile-goals" className="font-mono-tabular block text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/70">
                    Goals (comma-separated)
                  </label>
                  <input
                    id="profile-goals"
                    type="text"
                    required
                    value={goalsInput}
                    onChange={(e) => setGoalsInput(e.target.value)}
                    placeholder="strength, hypertrophy"
                    className="mt-1.5 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-2.5 text-sm outline-none focus:border-[#C45B3B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="profile-days" className="font-mono-tabular block text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/70">
                      Days / Week (1–7)
                    </label>
                    <input
                      id="profile-days"
                      type="number"
                      min={1}
                      max={7}
                      required
                      value={daysPerWeek}
                      onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                      className="font-mono-tabular mt-1.5 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-2.5 text-sm font-bold outline-none focus:border-[#C45B3B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-minutes" className="font-mono-tabular block text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/70">
                      Minutes (10–180)
                    </label>
                    <input
                      id="profile-minutes"
                      type="number"
                      min={10}
                      max={180}
                      required
                      value={minutesPerSession}
                      onChange={(e) => setMinutesPerSession(Number(e.target.value))}
                      className="font-mono-tabular mt-1.5 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-2.5 text-sm font-bold outline-none focus:border-[#C45B3B]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-equipment" className="font-mono-tabular block text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/70">
                    Equipment (comma-separated)
                  </label>
                  <input
                    id="profile-equipment"
                    type="text"
                    value={equipmentInput}
                    onChange={(e) => setEquipmentInput(e.target.value)}
                    placeholder="dumbbells, barbell, pull-up bar"
                    className="mt-1.5 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-2.5 text-sm outline-none focus:border-[#C45B3B]"
                  />
                </div>

                <div>
                  <label htmlFor="profile-restrictions" className="font-mono-tabular block text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/70">
                    Restrictions / Injuries (optional)
                  </label>
                  <input
                    id="profile-restrictions"
                    type="text"
                    value={restrictionsInput}
                    onChange={(e) => setRestrictionsInput(e.target.value)}
                    placeholder="e.g. knee pain"
                    className="mt-1.5 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-2.5 text-sm outline-none focus:border-[#C45B3B]"
                  />
                </div>

                {error && (
                  <p className="rounded-xl border border-[#C45B3B]/45 bg-[#F3DCD6] px-4 py-2.5 text-xs font-medium text-[#7A2312]">
                    {error}
                  </p>
                )}

                {notice && (
                  <p className="rounded-xl border border-[#5E7258]/40 bg-[#DCE4D3] px-4 py-2.5 text-xs font-medium text-[#0B0B0C]">
                    {notice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="btn-water relative flex w-full items-center justify-center gap-2 rounded-full bg-[#0B0B0C] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA] disabled:opacity-60"
                >
                  <WaterFillLayer color="#C45B3B" />
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <Save className="h-4 w-4" strokeWidth={2} />
                    <span>{saving ? 'SAVING...' : 'SAVE PROFILE'}</span>
                  </span>
                </button>
              </form>
            </section>

            {/* Right: Recommendations, Eligible Exercises & Today's Workout */}
            <div className="space-y-6 lg:col-span-7">
              {/* Recommendations */}
              <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                    <Sparkles className="h-4 w-4" />
                    TODAY&apos;S RECOMMENDATIONS
                  </span>
                  <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                    3 daily slots
                  </span>
                </div>

                {!hasProfile ? (
                  <p className="mt-4 text-sm text-[#0B0B0C]/70">
                    Save your fitness profile on the left to unlock personalized
                    workout recommendations.
                  </p>
                ) : !recommendations || recommendations.suggestions.every((s) => s === null) ? (
                  <p className="mt-4 text-sm text-[#0B0B0C]/70">
                    No active suggestion slots remaining for today.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {recommendations.suggestions.map((rec, slot) => {
                      if (!rec) return null
                      const href = studioHrefFor(rec.name)
                      return (
                        <div
                          key={`${rec.name}-${slot}`}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/70 px-5 py-4"
                        >
                          <div>
                            <p className="font-block text-lg leading-tight">
                              {rec.name}
                            </p>
                            <p className="mt-1 font-mono-tabular text-xs text-[#0B0B0C]/65">
                              {rec.muscle_groups.join(', ')} · {rec.difficulty}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {href ? (
                              <Link
                                to={href}
                                className="rounded-full bg-[#0B0B0C] px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#EEF1DA] hover:bg-[#C45B3B]"
                              >
                                TRAIN IN STUDIO
                              </Link>
                            ) : (
                              <span className="rounded-full border border-[rgba(11,11,12,0.15)] px-3 py-1.5 font-mono-tabular text-[10px] font-bold uppercase text-[#0B0B0C]/55">
                                Coming Soon
                              </span>
                            )}
                            <button
                              type="button"
                              title="Complete"
                              onClick={() => handleRecAction(slot, 'complete')}
                              className="rounded-full border border-[#5E7258]/40 bg-[#DCE4D3] p-2 text-[#283B24] hover:opacity-80"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Replace / Dismiss"
                              onClick={() => handleRecAction(slot, 'dismiss')}
                              className="rounded-full border border-[#C45B3B]/40 bg-[#F3DCD6] p-2 text-[#7A2312] hover:opacity-80"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Eligible Exercises */}
              <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                    <Dumbbell className="h-4 w-4" />
                    ELIGIBLE EXERCISES ({eligible.length})
                  </span>
                  <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                    Filtered for you
                  </span>
                </div>

                {!hasProfile ? (
                  <p className="mt-4 text-sm text-[#0B0B0C]/70">
                    Save your equipment and restrictions to filter compatible lifts.
                  </p>
                ) : eligible.length === 0 ? (
                  <p className="mt-4 text-sm text-[#0B0B0C]/70">
                    No exercises matched your current equipment/restrictions.
                  </p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {eligible.map((item) => {
                      const href = studioHrefFor(item.name)
                      return href ? (
                        <Link
                          key={item.name}
                          to={href}
                          className="rounded-full border border-[rgba(11,11,12,0.18)] bg-[#EEF1DA] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0C] hover:border-[#C45B3B] hover:text-[#C45B3B]"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <span
                          key={item.name}
                          className="rounded-full border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/60 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0C]/50"
                        >
                          {item.name} · Soon
                        </span>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Today's Workout Queue */}
              {todaysWorkout && (
                <section className="rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB] p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C45B3B]">
                      TODAY&apos;S WORKOUT QUEUE
                    </span>
                    <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                      {todaysWorkout.completed_count}/{todaysWorkout.total} done
                    </span>
                  </div>
                  {todaysWorkout.items.length === 0 ? (
                    <p className="mt-4 text-sm text-[#0B0B0C]/70">
                      No scheduled exercises for today ({todaysWorkout.date}).
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {todaysWorkout.items.map((item) => (
                        <div
                          key={item.scheduled_id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/70 px-4 py-3 text-sm"
                        >
                          <div>
                            <p className="font-grotesk-bold uppercase">{item.exercise}</p>
                            <p className="font-mono-tabular text-xs text-[#0B0B0C]/60">
                              {item.plan_name} · Day {item.day_number} · {item.sets}×{item.reps}
                            </p>
                          </div>
                          <span className="font-mono-tabular text-[10px] font-bold uppercase text-[#0B0B0C]/65">
                            {item.completed ? 'Done' : 'Pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
