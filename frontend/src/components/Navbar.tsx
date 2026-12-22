import gsap from 'gsap'
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { apiClient } from '../services/apiClient'
import { WaterFillLayer, WaterLink } from './WaterButton'

const MENU_ITEMS = [
  {
    index: '01',
    label: 'EDITORIAL',
    subtitle: 'Club Philosophy & Standards',
    to: '/',
    image: '/media/hero-gym.jpg',
  },
  {
    index: '02',
    label: 'MOVEMENTS',
    subtitle: 'Seven Calibrated Strength Lifts',
    to: '/#movements',
    image: '/media/squat.jpg',
  },
  {
    index: '03',
    label: 'AI STUDIO',
    subtitle: 'Live Form Telemetry Console',
    to: '/studio',
    image: '/media/spotter-session.jpg',
  },
  {
    index: '04',
    label: 'TRAINING LOG',
    subtitle: 'Daily Volume & Set History',
    to: '/history',
    image: '/media/studio-interior.jpg',
  },
]

export function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { isLight, toggleTheme } = useTheme()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hoveredIdx, setHoveredIdx] = useState(0)

  const overlayRef = useRef<HTMLDivElement>(null)
  const session = apiClient.getStoredSession()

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
            stagger: 0.07,
            duration: 0.6,
            delay: 0.22,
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

  function handleMenuClick(to: string) {
    setMenuOpen(false)
    if (to.startsWith('/#')) {
      const id = to.slice(2)
      if (pathname !== '/') {
        navigate('/')
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
        }, 120)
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
              ? 'border-b border-[rgba(11,11,12,0.12)] bg-[#FAF8F4]/90 py-3.5 backdrop-blur-md'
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

          {/* Right Controls: Theme Toggle + Studio CTA + Menu Trigger */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className={`btn-water group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors duration-300 ${
                isLight
                  ? 'border-[rgba(11,11,12,0.2)] bg-white text-[#0B0B0C] hover:text-[#FAF8F4]'
                  : 'border-[rgba(244,241,234,0.2)] bg-[#141416]/85 text-[#F4F1EA] hover:text-[#0B0B0C]'
              }`}
            >
              <WaterFillLayer color={isLight ? '#0B0B0C' : '#C8B69E'} />
              <span className="relative z-10 inline-flex items-center gap-2">
                {isLight ? (
                  <>
                    <Moon className="h-3.5 w-3.5" strokeWidth={2} />
                    <span className="hidden sm:inline">DARK</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5" strokeWidth={2} />
                    <span className="hidden sm:inline">WHITE</span>
                  </>
                )}
              </span>
            </button>

            <WaterLink
              to="/studio"
              waterColor={isLight ? '#C45B3B' : '#C8B69E'}
              className={`hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.18em] transition-colors duration-300 sm:inline-flex ${
                isLight
                  ? 'bg-[#0B0B0C] text-[#FAF8F4]'
                  : 'bg-[#F4F1EA] text-[#0B0B0C]'
              }`}
            >
              <span>STUDIO</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
            </WaterLink>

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

      {/* Full-Screen GSAP Editorial Menu Overlay */}
      <div
        ref={overlayRef}
        style={{ clipPath: 'inset(0% 0% 100% 0%)' }}
        className={`fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto pt-24 pb-8 md:pt-28 md:pb-10 ${
          menuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          isLight
            ? 'bg-arch-grid-light bg-[#FAF8F4] text-[#0B0B0C]'
            : 'bg-arch-grid-dark bg-studio-glow bg-[#0B0B0C] text-[#F4F1EA]'
        }`}
      >
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12">
          {/* Left: Oversized Block Links */}
          <nav className="flex flex-col divide-y divide-current/12 lg:col-span-7">
            {MENU_ITEMS.map((item, idx) => {
              const isActive = pathname === item.to
              return (
                <button
                  key={item.index}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleMenuClick(item.to)}
                  className="menu-link-item group flex items-center justify-between py-4 text-left transition-all duration-300 md:py-7"
                >
                  <div className="flex items-baseline gap-4 md:gap-8">
                    <span
                      className={`font-mono-tabular text-xs font-bold sm:text-sm ${
                        isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
                      }`}
                    >
                      {item.index}
                    </span>
                    <div className="pr-3">
                      <span
                        className={`font-block block whitespace-nowrap text-[clamp(1.45rem,6.2vw,3.1rem)] leading-none transition-transform duration-300 group-hover:translate-x-2 ${
                          isActive
                            ? isLight
                              ? 'text-[#C45B3B]'
                              : 'text-[#C8B69E]'
                            : ''
                        }`}
                      >
                        {item.label}
                      </span>
                      <span
                        className={`mt-2 block text-sm font-medium ${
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

          {/* Right: Live Hover Image Preview */}
          <div className="hidden lg:col-span-5 lg:block">
            <div
              className={`relative aspect-[4/5] w-full overflow-hidden rounded-3xl border ${
                isLight
                  ? 'border-[rgba(11,11,12,0.14)] bg-white'
                  : 'border-[rgba(244,241,234,0.14)] bg-[#141416]'
              }`}
            >
              {MENU_ITEMS.map((item, idx) => (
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
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-current/12 px-6 pt-6 text-xs font-bold uppercase tracking-[0.2em] md:px-12">
          <span className={isLight ? 'text-[#0B0B0C]/70' : 'text-[#9E998E]'}>
            SPOTTER ATHLETIC CLUB · 2026
          </span>
          {session && (
            <span
              className={`font-mono-tabular ${
                isLight ? 'text-[#C45B3B]' : 'text-[#C8B69E]'
              }`}
            >
              ACTIVE ATHLETE: @{session.username}
            </span>
          )}
        </div>
      </div>
    </>
  )
}
