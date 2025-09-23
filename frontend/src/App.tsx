import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';
import Discover from './pages/Discover';
import EventDetail from './pages/EventDetail';
import Search from './pages/Search.tsx';
import Itinerary from './pages/Itinerary';
import Tickets from './pages/Tickets';
import WeatherCenter from './pages/WeatherCenter';
import AIPlannerPage from './pages/AIPlannerPage';
import EventCreationDemo from './pages/EventCreationDemo';
//import Settings from './pages/Settings.bak';
//import Onboarding from './pages/Onboarding';
import AppBar from './components/AppBar';
import BottomNavigation from './components/BottomNavigation';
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
    <Router>
      <div className="app">
        <div className="app-layout">
          <AppBar />
          <div className="main-content">
            <Routes>
              <Route path="/" element={<Navigate to="/discover" replace />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/event/:id" element={<EventDetail />} />
              <Route path="/search" element={<Search />} />
              <Route path="/itinerary" element={<Itinerary />} />
              <Route path="/tickets" element={<Tickets />} />
              <Route path="/weather" element={<WeatherCenter />} />
              <Route path="/ai-planner" element={<AIPlannerPage />} />
              <Route path="/event-creation-demo" element={<EventCreationDemo />} />
              {/* <Route path="/settings" element={<Settings />} />
              <Route path="/onboarding" element={<Onboarding />} /> */}
            </Routes>
          </div>
          {isMobile && <BottomNavigation />}
        </div>
      </div>
    </Router>
  );
};

export default App;
