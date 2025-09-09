import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './index.css'
import { Navigation } from './components/Navigation'
import { HomePage, AboutPage, NotFoundPage } from './pages'

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <Navigation />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
