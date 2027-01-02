import { ArrowUpRight, Clock, Layers, Repeat } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { ApiError, apiClient } from '../services/apiClient'
import type { DailyHistoryEntry } from '../types/api'

export function HistoryPage() {
  const { isLight } = useTheme()
  const [entries, setEntries] = useState<DailyHistoryEntry[]>([])
  const [filter, setFilter] = useState<string>('All')
  const [loading, setLoading] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    setUnauthorized(false)
    apiClient
      .getWorkoutHistory()
      .then((rows) => setEntries(rows))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setUnauthorized(true)
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load workout history.',
          )
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const exerciseFilters = useMemo(() => {
    const unique = Array.from(new Set(entries.map((e) => e.exercise)))
    return ['All', ...unique]
  }, [entries])

  const filtered = useMemo(() => {
    if (filter === 'All') return entries
    return entries.filter((e) => e.exercise === filter)
  }, [entries, filter])

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, cur) => ({
        reps: acc.reps + cur.reps,
        sets: acc.sets + cur.sets,
        time: acc.time + cur.time_seconds,
      }),
      { reps: 0, sets: 0, time: 0 },
    )
  }, [filtered])

  const maxReps = useMemo(
    () => Math.max(1, ...filtered.map((e) => e.reps)),
    [filtered],
  )

  return (
    <main
      className={`min-h-screen pt-28 pb-24 transition-colors duration-500 ${
        isLight
          ? 'bg-arch-grid-light bg-[#EEF1DA] text-[#0B0B0C]'
          : 'bg-arch-grid-dark bg-studio-glow bg-[#0B0B0C] text-[#F4F1EA]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div
          className={`flex flex-wrap items-end justify-between gap-6 border-b pb-8 ${
            isLight
              ? 'border-[rgba(11,11,12,0.14)]'
              : 'border-[rgba(244,241,234,0.12)]'
          }`}
        >
          <div>
            <p
              className={`text-label-bold ${
                isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
              }`}
            >
              TRAINING ARCHIVE
            </p>
            <h1 className="font-block mt-3 text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.92]">
              TRAINING{' '}
              <span className={isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'}>
                LOG.
              </span>
            </h1>
          </div>
          <Link
            to="/exercises"
            className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.2em] transition-colors ${
              isLight
                ? 'bg-[#0B0B0C] text-[#EEF1DA] hover:bg-[#C45B3B]'
                : 'bg-[#F4F1EA] text-[#0B0B0C] hover:bg-[#C8B69E]'
            }`}
          >
            <span>Browse Libraries</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>

        {/* Summary KPI Strip */}
        <div
          className={`mt-10 grid grid-cols-1 divide-y border md:grid-cols-3 md:divide-x md:divide-y-0 ${
            isLight
              ? 'divide-[rgba(11,11,12,0.12)] border-[rgba(11,11,12,0.12)] bg-[#F6F8EB]'
              : 'divide-[rgba(244,241,234,0.12)] border-[rgba(244,241,234,0.12)] bg-[#141416]'
          }`}
        >
          <div className="p-8">
            <div className="flex items-center justify-between">
              <span
                className={`text-label-bold ${
                  isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                }`}
              >
                Total Reps
              </span>
              <Repeat
                className={`h-4 w-4 ${
                  isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                }`}
                strokeWidth={2}
              />
            </div>
            <p className="font-mono-tabular mt-4 text-4xl font-bold">
              {totals.reps}
            </p>
          </div>
          <div className="p-8">
            <div className="flex items-center justify-between">
              <span
                className={`text-label-bold ${
                  isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                }`}
              >
                Completed Sets
              </span>
              <Layers
                className={`h-4 w-4 ${
                  isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                }`}
                strokeWidth={2}
              />
            </div>
            <p
              className={`font-mono-tabular mt-4 text-4xl font-bold ${
                isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
              }`}
            >
              {totals.sets}
            </p>
          </div>
          <div className="p-8">
            <div className="flex items-center justify-between">
              <span
                className={`text-label-bold ${
                  isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                }`}
              >
                Active Time
              </span>
              <Clock
                className={`h-4 w-4 ${
                  isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                }`}
                strokeWidth={2}
              />
            </div>
            <p className="font-mono-tabular mt-4 text-4xl font-bold">
              {(totals.time / 60).toFixed(1)}
              <span
                className={`ml-1.5 text-base ${
                  isLight ? 'text-[#0B0B0C]/60' : 'text-[#9E998E]'
                }`}
              >
                min
              </span>
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-10 flex flex-wrap gap-2.5">
          {exerciseFilters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors ${
                filter === item
                  ? isLight
                    ? 'bg-[#0B0B0C] text-[#EEF1DA]'
                    : 'bg-[#C8B69E] text-[#0B0B0C]'
                  : isLight
                    ? 'border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] text-[#0B0B0C]/75 hover:border-[#0B0B0C]'
                    : 'border border-[rgba(244,241,234,0.14)] text-[#9E998E] hover:border-[#C8B69E] hover:text-[#F4F1EA]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Editorial Daily Volume Table */}
        <div
          className={`mt-8 overflow-x-auto rounded-3xl border ${
            isLight
              ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]'
              : 'border-[rgba(244,241,234,0.12)] bg-[#141416]'
          }`}
        >
          {loading ? (
            <p className="p-10 text-center font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] opacity-60">
              Loading training log...
            </p>
          ) : unauthorized ? (
            <div className="flex flex-col items-center gap-4 p-12 text-center">
              <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
                SIGN IN REQUIRED
              </p>
              <p className="max-w-md text-base opacity-80">
                Sign in or grab a Guest Pass to load your personal verified workout
                history from the backend.
              </p>
              <Link
                to="/auth"
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-[0.2em] ${
                  isLight
                    ? 'bg-[#0B0B0C] text-[#EEF1DA] hover:bg-[#C45B3B]'
                    : 'bg-[#F4F1EA] text-[#0B0B0C] hover:bg-[#C8B69E]'
                }`}
              >
                <span>Go to Sign In</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          ) : error ? (
            <p className="p-10 text-center text-sm font-semibold text-[#C45B3B]">
              {error}
            </p>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-4 p-12 text-center">
              <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] opacity-60">
                NO WORKOUTS LOGGED YET
              </p>
              <Link
                to="/exercises"
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-[0.2em] ${
                  isLight
                    ? 'bg-[#0B0B0C] text-[#EEF1DA] hover:bg-[#C45B3B]'
                    : 'bg-[#F4F1EA] text-[#0B0B0C] hover:bg-[#C8B69E]'
                }`}
              >
                <span>Start First Session</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          ) : (
          <table className="w-full text-left">
            <thead>
              <tr
                className={`border-b text-xs font-bold uppercase tracking-[0.2em] ${
                  isLight
                    ? 'border-[rgba(11,11,12,0.12)] text-[#0B0B0C]/60'
                    : 'border-[rgba(244,241,234,0.12)] text-[#9E998E]'
                }`}
              >
                <th className="px-4 py-4 sm:px-6">Date</th>
                <th className="px-4 py-4 sm:px-6">Movement</th>
                <th className="px-4 py-4 sm:px-6">Sets</th>
                <th className="px-4 py-4 sm:px-6">Reps</th>
                <th className="px-4 py-4 sm:px-6">Duration</th>
                <th className="hidden px-6 py-4 md:table-cell">Volume Bar</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y text-base ${
                isLight
                  ? 'divide-[rgba(11,11,12,0.08)]'
                  : 'divide-[rgba(244,241,234,0.08)]'
              }`}
            >
              {filtered.map((row, idx) => (
                <tr
                  key={`${row.date}-${row.exercise}-${idx}`}
                  className={`transition-colors ${
                    isLight ? 'hover:bg-[#EEF1DA]' : 'hover:bg-[#1B1B1E]'
                  }`}
                >
                  <td
                    className={`font-mono-tabular whitespace-nowrap px-4 py-4 text-sm sm:px-6 sm:py-5 ${
                      isLight ? 'text-[#0B0B0C]/65' : 'text-[#9E998E]'
                    }`}
                  >
                    {row.date}
                  </td>
                  <td className="font-grotesk-bold px-4 py-4 text-base uppercase sm:px-6 sm:py-5 sm:text-lg">
                    {row.exercise}
                  </td>
                  <td
                    className={`font-mono-tabular px-4 py-4 font-bold sm:px-6 sm:py-5 ${
                      isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                    }`}
                  >
                    {row.sets}
                  </td>
                  <td className="font-mono-tabular px-4 py-4 font-bold sm:px-6 sm:py-5">
                    {row.reps}
                  </td>
                  <td
                    className={`font-mono-tabular px-4 py-4 text-sm sm:px-6 sm:py-5 ${
                      isLight ? 'text-[#0B0B0C]/65' : 'text-[#9E998E]'
                    }`}
                  >
                    {row.time_seconds.toFixed(1)}s
                  </td>
                  <td className="hidden px-6 py-5 md:table-cell">
                    <div
                      className={`h-2 w-44 overflow-hidden rounded-full ${
                        isLight ? 'bg-[#E4E9CB]' : 'bg-[#0B0B0C]'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${
                          isLight ? 'bg-[#C45B3B]' : 'bg-[#C8B69E]'
                        }`}
                        style={{ width: `${(row.reps / maxReps) * 100}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      </div>
    </main>
  )
}
