import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function Navigation() {
  const location = useLocation()
  const { t } = useTranslation()

  const isActive = (path: string) => {
    return location.pathname === path
  }

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <Link
              to="/"
              className="text-xl font-bold text-gray-800 hover:text-pink-600 transition-colors"
            >
              Place App
            </Link>
            
            <div className="flex space-x-4">
              <Link
                to="/"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/') 
                    ? 'bg-pink-100 text-pink-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {t('navigation.home')}
              </Link>
              
              <Link
                to="/about"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/about') 
                    ? 'bg-pink-100 text-pink-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {t('navigation.about')}
              </Link>
              
              <Link
                to="/voice-chat"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/voice-chat') 
                    ? 'bg-pink-100 text-pink-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {t('navigation.voiceChat')}
              </Link>
              
              <Link
                to="/ai-planner"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/ai-planner') 
                    ? 'bg-pink-100 text-pink-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {t('navigation.aiPlanner')}
              </Link>
            </div>
          </div>
          
          <div className="text-sm text-gray-500">
            React + TypeScript + Zustand
          </div>
        </div>
      </div>
    </nav>
  )
}
