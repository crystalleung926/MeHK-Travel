import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const BottomNavigation: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();

  const navItems = [
    { path: '/discover', icon: '🌟', labelKey: 'navigation.bottomNav.discover' },
    { path: '/ai-router', icon: '🗺️', labelKey: 'navigation.bottomNav.aiRouter' },
    { path: '/ai-planner', icon: '🤖', labelKey: 'navigation.bottomNav.aiPlanner' },
    { path: '/weather', icon: '⛅', labelKey: 'navigation.bottomNav.weather' }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="flex items-center justify-around h-20 px-2 py-2">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center justify-center space-y-2 px-3 py-3 rounded-lg transition-colors min-w-0 flex-1 ${
              location.pathname === item.path 
                ? 'text-pink-600 bg-pink-50' 
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-xs font-medium truncate">{t(item.labelKey)}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
};

export default BottomNavigation;
