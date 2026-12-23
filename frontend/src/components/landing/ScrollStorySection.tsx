import HorizontalFeatureReveal, {
  type FeatureRevealProperty,
} from '../ui/horizontal-feature-reveal'

const CHAPTERS = [
  {
    index: '01',
    code: 'CALIBRATION',
    headline: 'LOCK IN YOUR STANCE.',
    body: 'Before a single kilo leaves the rack, SPOTTER maps your joint geometry in real time—establishing your baseline stance, shoulder stack, and bar line.',
    metric: 'BASELINE · 33 LANDMARKS',
    image: '/media/hero-gym.jpg',
  },
  {
    index: '02',
    code: 'DEPTH',
    headline: 'EARN EVERY INCH.',
    body: 'Partial reps don’t build real strength. Every descent is measured against anatomical depth thresholds—only full range of motion earns the rep.',
    metric: 'THRESHOLD · ≤ 92° FLEXION',
    image: '/media/squat.jpg',
  },
  {
    index: '03',
    code: 'SYMMETRY',
    headline: 'HOLD THE LINE UNDER FATIGUE.',
    body: 'When the final set gets heavy, form breaks first. Live bilateral tracking spots asymmetry and torso drift before your technique compromises.',
    metric: 'BALANCE · ≥ 95% SYMMETRY',
    image: '/media/spotter-session.jpg',
  },
  {
    index: '04',
    code: 'ARCHIVE',
    headline: 'EVERY SET RECORDED.',
    body: 'Completed sets, active time under tension, and daily movement totals flow directly into your Training Log—clean proof of disciplined work.',
    metric: 'LEDGER · DAILY VOLUME',
    image: '/media/studio-interior.jpg',
  },
]

export function ScrollStorySection() {
  const properties: FeatureRevealProperty[] = CHAPTERS.map((ch, idx) => ({
    number: ch.index,
    no: idx + 1,
    imgClass: `story-img-${idx + 1}`,
    titleClass: `property-title-story-${idx + 1}`,
    contentClass: `property-content-story-${idx + 1}`,
    title: ch.headline,
    subtitle: `CHAPTER ${ch.index} — ${ch.code}`,
    badge: ch.metric,
    image: ch.image,
    ctaTo: '/studio',
    ctaLabel: 'ENTER AI STUDIO',
    paragraphs: [ch.body],
  }))

  return (
    <div className="border-t border-[rgba(244,241,234,0.12)] bg-[#0E0E10]">
      <div className="mx-auto max-w-[1440px] px-6 pt-16 pb-4 md:px-12 md:pt-20">
        <p className="text-label-bold text-[#C8B69E]">
          SCROLL STORY — HOW EVERY REP IS EARNED
        </p>
      </div>
      <HorizontalFeatureReveal
        darkTheme
        bgColor="#0E0E10"
        imageParallaxRange={22}
        cardGap={12}
        properties={properties}
      />
    </div>
  )
}
