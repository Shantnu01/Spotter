import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { WaterFillLayer } from '../components/WaterButton'
import { apiClient } from '../services/apiClient'

type AuthTab = 'login' | 'register'

export function AuthPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<AuthTab>('login')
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
      if (tab === 'register') {
        const res = await apiClient.register({ username, password })
        setNotice(`Registered @${res.username}. Signing you in...`)
        await apiClient.login({ username, password })
        navigate('/dashboard')
      } else {
        await apiClient.login({ username, password })
        navigate('/dashboard')
      }
    } catch (err) {
      if (err instanceof Error && /already exists/i.test(err.message)) {
        setError('That username is already taken. Try signing in instead.')
      } else if (err instanceof Error && /invalid username|password/i.test(err.message)) {
        setError('Incorrect username or password. Please try again.')
      } else {
        setError('Unable to sign you in right now. Please try again in a moment.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-20 text-[#0B0B0C]">
      <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-10 px-6 md:px-12 lg:grid-cols-12">
        {/* Left: Sportsmanship Identity */}
        <div className="flex flex-col justify-center lg:col-span-5">
          <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
            ATHLETE CHECK-IN
          </p>
          <h1 className="font-block mt-3 text-[clamp(2.4rem,5vw,4rem)] leading-[0.94]">
            STEP ON THE FLOOR.
          </h1>
          <p className="font-body-lg mt-5 text-[#0B0B0C]/75">
            Sign in with your SPOTTER account to unlock the live AI Studio,
            personal profile, tailored recommendations, and verified workout log.
          </p>

          <div className="mt-8 space-y-3 border-t border-[rgba(11,11,12,0.14)] pt-6 text-xs font-bold uppercase tracking-[0.14em] text-[#0B0B0C]/70">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#C45B3B]" />
              <span>PRIVATE &amp; SECURE ATHLETE SESSIONS</span>
            </div>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-7">
          <div className="rounded-[2rem] border border-[rgba(11,11,12,0.16)] bg-[#F6F8EB] p-8 shadow-[0_18px_45px_rgba(11,11,12,0.08)] md:p-10">
            {/* Tab Switcher */}
            <div className="mb-8 flex gap-2 rounded-2xl border border-[rgba(11,11,12,0.12)] bg-[#EEF1DA] p-1.5">
              {(
                [
                  { id: 'login', label: 'SIGN IN' },
                  { id: 'register', label: 'REGISTER' },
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
                  placeholder="e.g. shantanu"
                  className="mt-2 w-full rounded-xl border border-[rgba(11,11,12,0.2)] bg-[#EEF1DA]/60 px-4 py-3 text-base text-[#0B0B0C] outline-none focus:border-[#C45B3B]"
                />
              </div>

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
                        : 'CREATE ACCOUNT'}
                  </span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}
