import { ArrowUpRight, LogOut, ShieldCheck, UserCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { WaterFillLayer, WaterLink } from '../components/WaterButton'
import { apiClient } from '../services/apiClient'
import type { SessionResponse } from '../types/api'

type AuthTab = 'login' | 'register' | 'guest'

export function AuthPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<AuthTab>('login')
  const [session, setSession] = useState<SessionResponse | null>(() =>
    apiClient.getStoredSession(),
  )
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      if (tab === 'guest') {
        const res = await apiClient.openSession(username)
        setSession(res)
        setNotice(`Guest athlete pass active for @${res.username}.`)
      } else if (tab === 'register') {
        const res = await apiClient.register({ username, password })
        setNotice(`Registered @${res.username}. You can now enter the studio.`)
        const loggedIn = await apiClient.login({ username, password })
        setSession(loggedIn)
      } else {
        const res = await apiClient.login({ username, password })
        setSession(res)
        navigate('/studio')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLogout() {
    setError(null)
    setNotice(null)
    try {
      await apiClient.logout()
      setSession(null)
      setNotice('Signed out cleanly.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log out')
    }
  }

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-20 text-[#0B0B0C]">
      <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-10 px-6 md:px-12 lg:grid-cols-12">
        {/* Left: Sportsmanship Identity */}
        <div className="flex flex-col justify-center lg:col-span-5">
          <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
            ATHLETE CHECK-IN · LIVE AUTH API
          </p>
          <h1 className="font-block mt-3 text-[clamp(2.4rem,5vw,4rem)] leading-[0.94]">
            STEP ON THE FLOOR.
          </h1>
          <p className="font-body-lg mt-5 text-[#0B0B0C]/75">
            Sign in to save verified sets, track daily training volume, and keep
            every clean rep tied to your athlete profile.
          </p>

          <div className="mt-8 space-y-3 border-t border-[rgba(11,11,12,0.14)] pt-6 text-xs font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/70">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#C45B3B]" />
              <span>POST /AUTH/REGISTER &amp; /AUTH/LOGIN</span>
            </div>
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-4 w-4 text-[#C45B3B]" />
              <span>POST /SESSIONS (QUICK GUEST PASS)</span>
            </div>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-7">
          <div className="rounded-[2rem] border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] p-8 shadow-[0_18px_45px_rgba(11,11,12,0.08)] md:p-10">
            {session ? (
              <div className="space-y-6">
                <div>
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
                    ACTIVE SESSION
                  </span>
                  <h2 className="font-block mt-2 text-3xl">
                    @{session.username}
                  </h2>
                  <p className="mt-2 text-sm text-[#0B0B0C]/70">
                    Athlete ID #{session.user_id} is ready for live workout
                    tracking and history sync.
                  </p>
                </div>

                {notice && (
                  <p className="rounded-xl border border-[#5E7258]/40 bg-[#DCE4D3] px-4 py-3 text-sm font-medium text-[#0B0B0C]">
                    {notice}
                  </p>
                )}

                <div className="flex flex-wrap gap-3">
                  <WaterLink
                    to="/studio"
                    waterColor="#C45B3B"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA]"
                  >
                    <span>GO TO STUDIO</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </WaterLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-full border border-[rgba(11,11,12,0.22)] bg-[#EEF1DA] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#0B0B0C] hover:border-[#C45B3B]"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={2} />
                    <span>SIGN OUT</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Tab Switcher */}
                <div className="mb-8 flex flex-wrap gap-2 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] p-1.5">
                  {(
                    [
                      { id: 'login', label: 'SIGN IN' },
                      { id: 'register', label: 'REGISTER' },
                      { id: 'guest', label: 'GUEST PASS' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id)
                        setError(null)
                        setNotice(null)
                      }}
                      className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.16em] transition-colors ${
                        tab === item.id
                          ? 'bg-[#0B0B0C] text-[#EEF1DA]'
                          : 'text-[#0B0B0C]/70 hover:text-[#0B0B0C]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="auth-username"
                      className="font-mono-tabular block text-xs font-bold uppercase tracking-[0.18em] text-[#0B0B0C]/75"
                    >
                      ATHLETE USERNAME
                    </label>
                    <input
                      id="auth-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. jordan_lifts"
                      className="mt-2 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-3 text-base text-[#0B0B0C] outline-none focus:border-[#C45B3B]"
                    />
                  </div>

                  {tab !== 'guest' && (
                    <div>
                      <label
                        htmlFor="auth-password"
                        className="font-mono-tabular block text-xs font-bold uppercase tracking-[0.18em] text-[#0B0B0C]/75"
                      >
                        PASSWORD (MIN 8 CHARS)
                      </label>
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="mt-2 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-3 text-base text-[#0B0B0C] outline-none focus:border-[#C45B3B]"
                      />
                    </div>
                  )}

                  {error && (
                    <p className="rounded-xl border border-[#C45B3B]/50 bg-[#F3DCD6] px-4 py-3 text-sm font-medium text-[#7A2312]">
                      {error}
                    </p>
                  )}

                  {notice && (
                    <p className="rounded-xl border border-[#5E7258]/40 bg-[#DCE4D3] px-4 py-3 text-sm font-medium text-[#0B0B0C]">
                      {notice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-water relative flex w-full items-center justify-center gap-2 rounded-full bg-[#0B0B0C] px-7 py-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#EEF1DA] disabled:opacity-60"
                  >
                    <WaterFillLayer color="#C45B3B" />
                    <span className="relative z-10 inline-flex items-center gap-2">
                      <span>
                        {submitting
                          ? 'WORKING...'
                          : tab === 'login'
                            ? 'SIGN IN'
                            : tab === 'register'
                              ? 'CREATE ACCOUNT'
                              : 'ENTER AS GUEST'}
                      </span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                    </span>
                  </button>

                  {apiClient.isMockMode && (
                    <p className="text-center font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#0B0B0C]/55">
                      MOCK MODE ACTIVE · SET VITE_API_MODE=live FOR FASTAPI
                    </p>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
