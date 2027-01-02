import gsap from 'gsap'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { apiClient } from '../services/apiClient'
import { WaterFillLayer, WaterLink } from './WaterButton'

const PUBLIC_TABS = [
  { label: 'HOME', to: '/', soon: false },
  { label: 'EXERCISES', to: '/exercises', soon: false },
  { label: 'HOW IT WORKS', to: '/#how-it-works', soon: false },
  { label: 'FEATURES', to: '/#features', soon: false },
]

const AUTH_TABS = [
  { label: 'DASHBOARD', to: '/', soon: false },
  { label: 'EXERCISES', to: '/exercises', soon: false },
  { label: 'HISTORY', to: '/history', soon: false },
]

const PUBLIC_MENU_ITEMS = [
  {
    index: '01',
    label: 'HOME',
    subtitle: 'Club Philosophy & Sportsmanship Standards',
    to: '/',
    image: '/media/hero-gym.jpg',
    soon: false,
  },
  {
    index: '02',
    label: 'EXERCISES',
    subtitle: 'All 10 Structured Workout Libraries',
    to: '/exercises',
    image: '/media/squat.jpg',
    soon: false,
  },
  {
    index: '03',
    label: 'HOW IT WORKS',
    subtitle: 'Live Form Verification & Studio Standard',
    to: '/#how-it-works',
    image: '/media/spotter-session.jpg',
    soon: false,
  },
  {
    index: '04',
    label: 'FEATURES',
    subtitle: 'Inside the SPOTTER Telemetry Platform',
    to: '/#features',
    image: '/media/studio-interior.jpg',
    soon: false,
  },
  {
    index: '05',
    label: 'SIGN IN',
    subtitle: 'Sign In or Create Your Athlete Account',
    to: '/auth',
    image: '/media/press.jpg',
    soon: false,
  },
]

const AUTH_MENU_ITEMS = [
  {
    index: '01',
    label: 'DASHBOARD',
    subtitle: 'Profile, Recommendations & Today’s Workout',
    to: '/',
    image: '/media/hero-gym.jpg',
    soon: false,
  },
  {
    index: '02',
    label: 'EXERCISES',
    subtitle: 'All 10 Structured Workout Libraries',
    to: '/exercises',
    image: '/media/squat.jpg',
    soon: false,
  },
  {
    index: '03',
    label: 'HISTORY',
    subtitle: 'Daily Volume & Verified Set Log',
    to: '/history',
    image: '/media/studio-interior.jpg',
    soon: false,
  },
  {
    index: '04',
    label: 'PROFILE',
    subtitle: 'Fitness Goals, Equipment & Restrictions',
    to: '/profile',
    image: '/media/press.jpg',
    soon: false,
  },
]

export function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { isLight } = useTheme()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hoveredIdx, setHoveredIdx] = useState(0)
  const [session, setSession] = useState(() => apiClient.getStoredSession())

  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const syncAuth = () => setSession(apiClient.getStoredSession())
    window.addEventListener('spotter:auth-changed', syncAuth)
    return () => window.removeEventListener('spotter:auth-changed', syncAuth)
  }, [])

  useEffect(() => {
    setSession(apiClient.getStoredSession())
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return

    if (menuOpen) {
      document.body.style.overflow = 'hidden'
      const ctx = gsap.context(() => {
        gsap.fromTo(
          overlay,
          { clipPath: 'inset(0% 0% 100% 0%)', opacity: 1 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.65,
            ease: 'power4.inOut',
          },
        )
        gsap.fromTo(
          '.menu-link-item',
          { y: 44, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.06,
            duration: 0.55,
            delay: 0.18,
            ease: 'power3.out',
          },
        )
      }, overlayRef)
      return () => {
        ctx.revert()
        document.body.style.overflow = ''
      }
    } else {
      document.body.style.overflow = ''
      gsap.set(overlay, { clipPath: 'inset(0% 0% 100% 0%)' })
    }
  }, [menuOpen])

  const navTabs = session ? AUTH_TABS : PUBLIC_TABS
  const menuItems = session ? AUTH_MENU_ITEMS : PUBLIC_MENU_ITEMS

  function handleMenuClick(to: string) {
    setMenuOpen(false)
    if (to.startsWith('/#')) {
      const id = to.slice(2)
      if (pathname !== '/') {
        navigate('/')
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
        }, 160)
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
      }
    } else {
      navigate(to)
    }
  }

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? isLight
              ? 'border-b border-[rgba(11,11,12,0.12)] bg-[#EEF1DA]/90 py-3.5 backdrop-blur-md'
              : 'border-b border-[rgba(244,241,234,0.12)] bg-[#0B0B0C]/85 py-3.5 backdrop-blur-md'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 md:px-12">
          {/* Brand Wordmark */}
          <Link to="/" className="group flex shrink-0 items-center gap-3">
            <span
              className={`font-block text-xl tracking-[0.14em] ${
                isLight ? 'text-[#0B0B0C]' : 'text-[#F4F1EA]'
              }`}
            >
              SPOTTER
            </span>
            <span
              className={`hidden h-2 w-2 rounded-full sm:inline-block ${
                isLight ? 'bg-[#C45B3B]' : 'bg-[#C8B69E]'
              }`}
            />
          </Link>

          {/* Center: Auth-aware Sportsmanship Tabs (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className={`hidden items-center gap-1 rounded-full border p-1 xl:flex ${
              isLight
                ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]/85 backdrop-blur-md'
                : 'border-[rgba(244,241,234,0.14)] bg-[#141416]/85 backdrop-blur-md'
            }`}
          >
            {navTabs.map((tab) => {
              const isActive =
                tab.to === '/'
                  ? pathname === '/' || pathname === '/dashboard'
                  : tab.to === '/exercises'
                    ? pathname.startsWith('/exercises')
                    : pathname === tab.to
              const isHash = tab.to.startsWith('/#')
              return isHash ? (
                <button
                  key={tab.to}
                  type="button"
                  onClick={() => handleMenuClick(tab.to)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
                    isLight
                      ? 'text-[#0B0B0C]/75 hover:bg-[#EEF1DA] hover:text-[#0B0B0C]'
                      : 'text-[#F4F1EA]/75 hover:bg-[#232326] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              ) : (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
                    isActive
                      ? isLight
                        ? 'bg-[#0B0B0C] text-[#EEF1DA]'
                        : 'bg-[#F4F1EA] text-[#0B0B0C]'
                      : isLight
                        ? 'text-[#0B0B0C]/75 hover:bg-[#EEF1DA] hover:text-[#0B0B0C]'
                        : 'text-[#F4F1EA]/75 hover:bg-[#232326] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.soon && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[8px] font-extrabold leading-none tracking-[0.1em] ${
                        isActive
                          ? 'bg-[#C45B3B] text-white'
                          : isLight
                            ? 'bg-[#C45B3B]/15 text-[#C45B3B]'
                            : 'bg-[#C8B69E]/20 text-[#C8B69E]'
                      }`}
                    >
                      SOON
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Right Controls: Profile/Sign In + Menu Trigger */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {session ? (
              <Link
                to="/profile"
                className={`hidden whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.16em] transition-colors sm:inline-flex ${
                  isLight
                    ? 'border-[rgba(11,11,12,0.2)] bg-[#F6F8EB]/90 text-[#0B0B0C] hover:border-[#C45B3B]'
                    : 'border-[rgba(244,241,234,0.24)] bg-[#141416]/90 text-[#F4F1EA] hover:border-[#C8B69E]'
                }`}
              >
                @{session.username}
              </Link>
            ) : (
              <WaterLink
                to="/auth"
                waterColor={isLight ? '#C45B3B' : '#C8B69E'}
                className={`hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.18em] transition-colors duration-300 sm:inline-flex ${
                  isLight
                    ? 'bg-[#0B0B0C] text-[#FAF8F4]'
                    : 'bg-[#F4F1EA] text-[#0B0B0C]'
                }`}
              >
                <span>SIGN IN</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </WaterLink>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className={`btn-water group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.18em] transition-colors duration-300 ${
                isLight
                  ? 'border-[#0B0B0C] bg-[#0B0B0C] text-[#FAF8F4]'
                  : 'border-[rgba(244,241,234,0.26)] bg-[#141416]/90 text-[#F4F1EA] hover:text-[#0B0B0C]'
              }`}
            >
              <WaterFillLayer color={isLight ? '#C45B3B' : '#C8B69E'} />
              <span className="relative z-10 inline-flex items-center gap-2">
                {menuOpen ? (
                  <>
                    <X className="h-4 w-4" strokeWidth={2} />
                    <span>CLOSE</span>
                  </>
                ) : (
                  <>
                    <Menu className="h-4 w-4" strokeWidth={2} />
                    <span>MENU</span>
                  </>
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen GSAP Editorial Menu Overlay (data-lenis-prevent enables scrolling) */}
      <div
        ref={overlayRef}
        data-lenis-prevent=""
        style={{
          clipPath: 'inset(0% 0% 100% 0%)',
          WebkitOverflowScrolling: 'touch',
        }}
        className={`fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto overscroll-contain pt-24 pb-10 md:pt-28 md:pb-12 ${
          menuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          isLight
            ? 'bg-arch-grid-light bg-[#EEF1DA] text-[#0B0B0C]'
            : 'bg-arch-grid-dark bg-studio-glow bg-[#0B0B0C] text-[#F4F1EA]'
        }`}
      >
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12">
          {/* Left: Scrollable Oversized Block Links */}
          <nav className="flex flex-col divide-y divide-current/12 lg:col-span-7">
            {menuItems.map((item, idx) => {
              const isActive = pathname === item.to
              return (
                <button
                  key={item.index}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleMenuClick(item.to)}
                  className="menu-link-item group flex items-center justify-between py-4 text-left transition-all duration-300 md:py-5"
                >
                  <div className="flex items-baseline gap-4 md:gap-7">
                    <span
                      className={`font-mono-tabular text-xs font-bold sm:text-sm ${
                        isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                      }`}
                    >
                      {item.index}
                    </span>
                    <div className="pr-3">
                      <span className="inline-flex flex-wrap items-center gap-3">
                        <span
                          className={`font-block block whitespace-nowrap text-[clamp(1.3rem,5vw,2.5rem)] leading-none transition-transform duration-300 group-hover:translate-x-2 ${
                            isActive
                              ? isLight
                                ? 'text-[#C45B3B]'
                                : 'text-[#C8B69E]'
                              : ''
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.soon && (
                          <span className="rounded-full border border-[#C45B3B]/45 bg-[#C45B3B]/15 px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#C45B3B]">
                            SOON
                          </span>
                        )}
                      </span>
                      <span
                        className={`mt-1.5 block text-sm font-medium ${
                          isLight ? 'text-[#0B0B0C]/65' : 'text-[#9E998E]'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-6 w-6 shrink-0 opacity-40 transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100"
                    strokeWidth={2}
                  />
                </button>
              )
            })}
          </nav>

          {/* Right: Sticky Live Hover Image Preview */}
          <div className="hidden lg:sticky lg:top-28 lg:col-span-5 lg:block">
            <div
              className={`relative aspect-[4/5] w-full overflow-hidden rounded-3xl border ${
                isLight
                  ? 'border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]'
                  : 'border-[rgba(244,241,234,0.14)] bg-[#141416]'
              }`}
            >
              {menuItems.map((item, idx) => (
                <img
                  key={item.index}
                  src={item.image}
                  alt={item.label}
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
                    isLight ? 'daylight-photo' : 'editorial-photo'
                  } ${
                    hoveredIdx === idx
                      ? 'scale-100 opacity-100'
                      : 'scale-105 opacity-0'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Overlay Rail */}
        <div className="mx-auto mt-8 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-current/12 px-6 pt-6 text-xs font-bold uppercase tracking-[0.2em] md:px-12">
          <span className={isLight ? 'text-[#0B0B0C]/70' : 'text-[#9E998E]'}>
            SPOTTER ATHLETIC CLUB · 2026
          </span>
          {session && (
            <Link
              to="/profile"
              onClick={() => setMenuOpen(false)}
              className={`font-mono-tabular ${
                isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
              }`}
            >
              ACTIVE ATHLETE: @{session.username}
            </Link>
          )}
        </div>
      </div>
    </>
  )
}
