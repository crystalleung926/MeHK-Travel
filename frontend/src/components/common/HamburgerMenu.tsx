import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const HamburgerMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();

  const navItems = [
    { path: '/discover', icon: '🎭', labelKey: 'navigation.bottomNav.discover' },
    { path: '/ai-router', icon: '🗺️', labelKey: 'navigation.bottomNav.aiRouter' },
    { path: '/ai-planner', icon: '🤖', labelKey: 'navigation.bottomNav.aiPlanner' },
    { path: '/weather', icon: '⛅', labelKey: 'navigation.bottomNav.weather' }
  ];

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="relative">
      {/* Hamburger Button */}
      <button
        onClick={toggleMenu}
        className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Toggle navigation menu"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
            onClick={toggleMenu}
          />
          
          {/* Menu */}
          <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={toggleMenu}
                  className={`flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-gradient-to-r hover:from-pink-50 hover:to-purple-50 transition-colors ${
                    isActive ? 'bg-gradient-to-r from-pink-100 to-purple-100 text-pink-700' : ''
                  }`}
                >
                  <span className="text-2xl">{item.icon}</span>
                  <span className="font-medium">{t(item.labelKey)}</span>
                  {isActive && (
                    <div className="ml-auto w-2 h-2 bg-pink-500 rounded-full"></div>
                  )}
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default HamburgerMenu;
