import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Preloader } from './components/Preloader'
import { SmoothScrollProvider } from './components/SmoothScrollProvider'
import { ThemeProvider } from './context/ThemeContext'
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
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </SmoothScrollProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
