import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Preloader } from './components/Preloader'
import { SmoothScrollProvider } from './components/SmoothScrollProvider'
import { ThemeProvider } from './context/ThemeContext'
import { AuthPage } from './pages/AuthPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { DashboardPage } from './pages/DashboardPage'
import { ExercisesPage } from './pages/ExercisesPage'
import { HistoryPage } from './pages/HistoryPage'
import { LandingPage } from './pages/LandingPage'
import { LibraryDetailPage } from './pages/LibraryDetailPage'
import { ProfilePage } from './pages/ProfilePage'
import { StudioPage } from './pages/StudioPage'
import { apiClient } from './services/apiClient'

function HomeRoute() {
  const [session, setSession] = useState(() => apiClient.getStoredSession())

  useEffect(() => {
    const sync = () => setSession(apiClient.getStoredSession())
    window.addEventListener('spotter:auth-changed', sync)
    return () => window.removeEventListener('spotter:auth-changed', sync)
  }, [])

  return session ? <DashboardPage /> : <LandingPage />
}

export function App() {
  return (
    <ThemeProvider>
      <Preloader />
      <BrowserRouter>
        <SmoothScrollProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/exercises" element={<ExercisesPage />} />
            <Route path="/exercises/:libraryId" element={<LibraryDetailPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/rooms" element={<ComingSoonPage feature="rooms" />} />
            <Route
              path="/leaderboard"
              element={<ComingSoonPage feature="leaderboard" />}
            />
          </Routes>
        </SmoothScrollProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
