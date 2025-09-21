import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import HamburgerMenu from './HamburgerMenu';

const AppBar: React.FC = () => {
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Get page title based on current route
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/discover':
        return '探索活動';
      case '/search':
        return '搜尋活動';
      case '/ai-planner':
        return 'AI 行程規劃';
      case '/tickets':
        return '票券管理';
      case '/weather':
        return '天氣中心';
      case '/itinerary':
        return '行程規劃';
      default:
        return 'AI Mega Travel HK';
    }
  };

  return (
    <div className="bg-white shadow-lg border-b border-pink-200 p-4 z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">AI</span>
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
              AI Mega Travel HK
            </h1>
            <p className="text-sm text-gray-600">{getPageTitle()}</p>
          </div>
        </div>
        
        {/* Desktop Hamburger Menu */}
        {!isMobile && <HamburgerMenu />}
      </div>
    </div>
  );
};

export default AppBar;
