import { HeroSection } from '../components/landing/HeroSection'
import { KineticStripSection } from '../components/landing/KineticStripSection'
import { ManifestoSection } from '../components/landing/ManifestoSection'
import { PinnedMovementsSection } from '../components/landing/PinnedMovementsSection'
import { ScrollStorySection } from '../components/landing/ScrollStorySection'
import { StudioTiersFooter } from '../components/landing/StudioTiersFooter'
import { LightLandingView } from '../components/light/LightLandingView'
import TokyoSkylineHero from '../components/ui/sunset-skyline-hero'
import { useTheme } from '../context/ThemeContext'

// Toggle to false to roll back Dark Mode to the static HeroSection
const USE_DARK_VIDEO_HERO = true

export function LandingPage() {
  const { isLight } = useTheme()

  if (isLight) {
    return (
      <main>
        <LightLandingView />
      </main>
    )
  }

  return (
    <main>
      {USE_DARK_VIDEO_HERO ? (
        <TokyoSkylineHero
          videoSrc="/media/sunset-runner.mp4"
          posterSrc="/media/hero-gym.jpg"
          title="OWN EVERY SINGLE REP."
          brandMark="SPOTTER"
          scrollHint="SCROLL TO REVEAL"
          hideNav
          autoPlayLoop
          lightTheme={false}
          scrubDistance={1000}
        />
      ) : (
        <HeroSection />
      )}
      <ManifestoSection />
      <ScrollStorySection />
      <PinnedMovementsSection />
      <KineticStripSection />
      <StudioTiersFooter />
    </main>
  )
}
