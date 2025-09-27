import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import HamburgerMenu from './HamburgerMenu';
import LanguageSwitcher from './LanguageSwitcher';

const AppBar: React.FC = () => {
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();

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
        return t('navigation.discover');
      case '/search':
        return t('navigation.search');
      case '/ai-planner':
        return t('navigation.aiPlanner');
      case '/tickets':
        return t('navigation.tickets');
      case '/weather':
        return t('navigation.weather');
      case '/itinerary':
        return t('navigation.itinerary');
      default:
        return t('app.title');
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
              {t('app.title')}
            </h1>
            <p className="text-sm text-gray-600">{getPageTitle()}</p>
          </div>
        </div>
        
        {/* Desktop Controls */}
        {!isMobile && (
          <div className="flex items-center space-x-4">
            <LanguageSwitcher />
            <HamburgerMenu />
          </div>
        )}
      </div>

    </div>
  );
};

export default AppBar;
