import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const BottomNavigation: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();

  const navItems = [
    { path: '/discover', icon: '🎭', label: t('navigation.bottomNav.discover') },
    { path: '/ai-router', icon: '🗺️', label: t('navigation.bottomNav.aiRouter') },
    { path: '/ai-planner', icon: '🤖', label: t('navigation.bottomNav.aiPlanner') },
    { path: '/search', icon: '🔍', label: t('navigation.bottomNav.search') },
    { path: '/weather', icon: '⛅', label: t('navigation.bottomNav.weather') }
  ];

  return (
    <nav className="bottom-navigation">
      {navItems.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
};

export default BottomNavigation;
