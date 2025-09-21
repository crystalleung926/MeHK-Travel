import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const BottomNavigation: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/discover', icon: '🎭', label: '探索' },
    { path: '/search', icon: '🔍', label: '搜尋' },
    { path: '/ai-planner', icon: '🤖', label: 'AI 行程' },
    { path: '/tickets', icon: '🎫', label: '票券' },
    { path: '/weather', icon: '⛅', label: '天氣' }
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
