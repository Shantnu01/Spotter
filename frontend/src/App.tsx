import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Preloader } from './components/Preloader'
import { SmoothScrollProvider } from './components/SmoothScrollProvider'
import { ThemeProvider } from './context/ThemeContext'
import { AuthPage } from './pages/AuthPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { ExercisesPage } from './pages/ExercisesPage'
import { HistoryPage } from './pages/HistoryPage'
import { LandingPage } from './pages/LandingPage'
import { StudioPage } from './pages/StudioPage'

export function App() {
  return (
    <ThemeProvider>
      <Preloader />
      <BrowserRouter>
        <SmoothScrollProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/exercises" element={<ExercisesPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/rooms" element={<ComingSoonPage feature="rooms" />} />
            <Route
              path="/leaderboard"
              element={<ComingSoonPage feature="leaderboard" />}
            />
            <Route
              path="/programs"
              element={<ComingSoonPage feature="programs" />}
            />
          </Routes>
        </SmoothScrollProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
