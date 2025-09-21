import React from 'react';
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
//import Settings from './pages/Settings.bak';
//import Onboarding from './pages/Onboarding';
import BottomNavigation from './components/BottomNavigation';
import './App.css';

const App: React.FC = () => {
  return (
    <Router>
      <div className="app">
        <div className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/discover" replace />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/event/:id" element={<EventDetail />} />
            <Route path="/search" element={<Search />} />
           <Route path="/itinerary" element={<Itinerary />} />
            <Route path="/tickets" element={<Tickets />} />
            <Route path="/weather" element={<WeatherCenter />} />
            {/* <Route path="/settings" element={<Settings />} />
            <Route path="/onboarding" element={<Onboarding />} /> */}
          </Routes>
        </div>
        <BottomNavigation />
      </div>
    </Router>
  );
};

export default App;
