import { ArrowLeft, ArrowUpRight, CalendarDays, Trophy, Users } from 'lucide-react'
import { WaterLink } from '../components/WaterButton'

export type UpcomingFeatureKey = 'rooms' | 'leaderboard' | 'programs'

interface FeatureMeta {
  code: string
  badge: string
  title: string
  subtitle: string
  description: string
  highlights: string[]
  icon: typeof Users
  accent: string
  paperClass: string
}

const FEATURES: Record<UpcomingFeatureKey, FeatureMeta> = {
  rooms: {
    code: 'UPCOMING 01',
    badge: 'MULTIPLAYER ARENA · COMING SOON',
    title: 'TRAINING ROOMS',
    subtitle: 'Train head-to-head with honest reps and shared cadence.',
    description:
      'Live club rooms—where athletes squad up, share real-time rep counters, and hold each other to competition-standard form—are on our roadmap. The backend room API isn’t live yet.',
    highlights: [
      'Private club & squad lobbies',
      'Live shared rep-count scoreboard',
      'Mutual full-ROM form verification',
      'Respect-first sportsmanship etiquette',
    ],
    icon: Users,
    accent: '#C45B3B',
    paperClass: 'bg-normal-paper',
  },
  leaderboard: {
    code: 'UPCOMING 02',
    badge: 'CLUB RANKINGS · COMING SOON',
    title: 'LEADERBOARD',
    subtitle: 'Verified effort, clean lockouts, zero ego lifting.',
    description:
      'Seasonal club standings, weekly clean-rep streaks, and fair-play badges powered by verified pose telemetry are coming soon. The ranking backend endpoints are not yet built.',
    highlights: [
      'Weekly verified-rep club tables',
      'Strict form-accuracy bonus tiers',
      'Discipline & consistency streaks',
      'Exercise-specific personal records',
    ],
    icon: Trophy,
    accent: '#B57B2B',
    paperClass: 'bg-folded-kraft',
  },
  programs: {
    code: 'UPCOMING 03',
    badge: 'TRAINING SPLITS · COMING SOON',
    title: 'PROGRAMS',
    subtitle: 'Structured multi-week blocks built for steady progression.',
    description:
      'Coach-designed strength, hypertrophy, and athletic-conditioning splits that automatically load your daily sets and reps into the AI Studio are coming soon. The programs API isn’t live yet.',
    highlights: [
      '4-week & 8-week strength blocks',
      'Auto-filled Studio set/rep targets',
      'Built-in deload & recovery pacing',
      'Track completion across your log',
    ],
    icon: CalendarDays,
    accent: '#5E7258',
    paperClass: 'bg-cardstock-paper',
  },
}

interface ComingSoonPageProps {
  feature: UpcomingFeatureKey
}

export function ComingSoonPage({ feature }: ComingSoonPageProps) {
  const meta = FEATURES[feature]
  const Icon = meta.icon

  return (
    <main className="bg-crumpled-paper min-h-[100dvh] pt-28 pb-20 text-[#0B0B0C]">
      <div className="mx-auto max-w-[1160px] px-6 md:px-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
              {meta.code}
            </span>
            <span className="rounded-full border border-[rgba(11,11,12,0.18)] bg-[#F6F8EB] px-3.5 py-1 font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C]">
              COMING SOON
            </span>
          </div>
          <span className="font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-[#0B0B0C]/60">
            BACKEND API PENDING
          </span>
        </div>

        <section
          className={`${meta.paperClass} relative overflow-hidden rounded-[2rem] border border-[rgba(11,11,12,0.16)] p-8 shadow-[0_18px_45px_rgba(11,11,12,0.08)] md:p-14`}
        >
          <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div
                style={{ backgroundColor: meta.accent }}
                className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl text-[#FAF8F4] shadow-sm"
              >
                <Icon className="h-7 w-7" strokeWidth={2} />
              </div>

              <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-[#C45B3B]">
                {meta.badge}
              </p>

              <h1 className="font-block mt-3 text-[clamp(2.4rem,6vw,4.8rem)] leading-[0.92] text-[#0B0B0C]">
                {meta.title}
              </h1>

              <p className="font-body-lg mt-4 font-bold text-[#0B0B0C]">
                {meta.subtitle}
              </p>

              <p className="font-body-lg mt-4 max-w-xl text-[#0B0B0C]/75">
                {meta.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <WaterLink
                  to="/studio"
                  waterColor="#C45B3B"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0C] px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEF1DA]"
                >
                  <span>ENTER LIVE STUDIO</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </WaterLink>
                <WaterLink
                  to="/exercises"
                  waterColor="#0B0B0C"
                  className="inline-flex items-center gap-2 rounded-full border border-[rgba(11,11,12,0.22)] bg-[#F6F8EB] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#0B0B0C] hover:text-[#EEF1DA]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                  <span>EXPLORE EXERCISES</span>
                </WaterLink>
              </div>
            </div>

            <aside className="w-full shrink-0 rounded-3xl border border-[rgba(11,11,12,0.14)] bg-[#F6F8EB]/95 p-6 lg:w-[340px]">
              <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.2em] text-[#C45B3B]">
                PLANNED CAPABILITIES
              </p>
              <ul className="mt-5 space-y-3.5">
                {meta.highlights.map((item, idx) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 border-b border-[rgba(11,11,12,0.1)] pb-3 text-sm font-medium text-[#0B0B0C]/85 last:border-b-0 last:pb-0"
                  >
                    <span className="font-mono-tabular text-xs font-bold text-[#C45B3B]">
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-2xl border border-dashed border-[rgba(11,11,12,0.22)] bg-[#EEF1DA]/70 px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0C]/70">
                STATUS: COMING SOON — NO BACKEND ENDPOINT YET
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  )
}
