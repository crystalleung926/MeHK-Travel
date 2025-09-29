import React, { useState, useEffect, Suspense } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';
import Discover from './pages/Discover';
import EventDetail from './pages/EventDetail';
import Itinerary from './pages/Itinerary';
import WeatherCenter from './pages/WeatherCenter';
import AIPlannerPage from './pages/AIPlannerPage';
import AIRouterPage from './pages/AIRouterPage';
import ExplorationLandingPage from './pages/ExplorationLandingPage';
//import Settings from './pages/Settings.bak';
//import Onboarding from './pages/Onboarding';
import AppBar from './components/common/AppBar';
import BottomNavigation from './components/common/BottomNavigation';
import './App.css';

const App: React.FC = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Router>
        <div className="app">
          <div className="app-layout">
            <AppBar />
            <div className="main-content">
              <Routes>
                <Route path="/" element={<Navigate to="/discover" replace />} />
                <Route path="/discover" element={<ExplorationLandingPage />} />
                <Route path="/events" element={<Discover />} />
                <Route path="/event/:id" element={<EventDetail />} />
                <Route path="/itinerary" element={<Itinerary />} />
                <Route path="/weather" element={<WeatherCenter />} />
                <Route path="/ai-planner" element={<AIPlannerPage />} />
                <Route path="/ai-router" element={<AIRouterPage />} />
                {/* <Route path="/settings" element={<Settings />} />
                <Route path="/onboarding" element={<Onboarding />} /> */}
              </Routes>
            </div>
            {isMobile && <BottomNavigation />}
          </div>
        </div>
      </Router>
    </Suspense>
  );
};

export default App;
