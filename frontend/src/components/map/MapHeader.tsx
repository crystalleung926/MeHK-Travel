import React from 'react';
import { MapPin, Search, Route, Umbrella, Accessibility, Luggage } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface MapHeaderProps {
  title?: string;
  onToggleSearch: () => void;
  showRoute?: boolean;
  onToggleRoute?: () => void;
  showRainAvoidance?: boolean;
  onToggleRainAvoidance?: () => void;
  rainCoverage?: number;
  showAccessibility?: boolean;
  onToggleAccessibility?: () => void;
  showLuggageStorage?: boolean;
  onToggleLuggageStorage?: () => void;
  className?: string;
}

export const MapHeader: React.FC<MapHeaderProps> = ({
  title,
  onToggleSearch,
  showRoute = false,
  onToggleRoute,
  showRainAvoidance = false,
  onToggleRainAvoidance,
  rainCoverage,
  showAccessibility = false,
  onToggleAccessibility,
  showLuggageStorage = false,
  onToggleLuggageStorage,
  className = ""
}) => {
  const { t } = useTranslation();
  return (
    <div className={`p-4 border-b border-pink-100 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <MapPin className="w-5 h-5 text-pink-500" />
          <h2 className="text-lg font-semibold text-gray-800">{title || t('map.title')}</h2>
        </div>
        <div className="flex items-center space-x-2">
          {onToggleRoute && (
            <button
              onClick={onToggleRoute}
              className={`p-2 rounded-lg transition-all duration-200 ${
                showRoute 
                  ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white' 
                  : 'bg-gradient-to-r from-pink-100 to-purple-100 hover:from-pink-200 hover:to-purple-200 text-pink-600'
              }`}
              title={showRoute ? "隱藏路線" : "顯示路線"}
            >
              <Route className="w-4 h-4" />
            </button>
          )}
          
          {onToggleRainAvoidance && (
            <button
              onClick={onToggleRainAvoidance}
              className={`p-2 rounded-lg transition-all duration-200 ${
                showRainAvoidance 
                  ? 'bg-gradient-to-r from-pink-500 to-pink-600 text-white' 
                  : 'bg-gradient-to-r from-pink-100 to-pink-200 hover:from-pink-200 hover:to-pink-300 text-pink-600'
              }`}
              title={showRainAvoidance ? `關閉避雨模式 (${rainCoverage}% 遮雨)` : "開啟避雨模式"}
            >
              <Umbrella className="w-4 h-4" />
            </button>
          )}
          
          {onToggleAccessibility && (
            <button
              onClick={onToggleAccessibility}
              className={`p-2 rounded-lg transition-all duration-200 ${
                showAccessibility 
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' 
                  : 'bg-gradient-to-r from-green-100 to-green-200 hover:from-green-200 hover:to-green-300 text-green-600'
              }`}
              title={showAccessibility ? "關閉無障礙模式" : "開啟無障礙模式"}
            >
              <Accessibility className="w-4 h-4" />
            </button>
          )}
          
          {onToggleLuggageStorage && (
            <button
              onClick={onToggleLuggageStorage}
              className={`p-2 rounded-lg transition-all duration-200 ${
                showLuggageStorage 
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white' 
                  : 'bg-gradient-to-r from-orange-100 to-orange-200 hover:from-orange-200 hover:to-orange-300 text-orange-600'
              }`}
              title={showLuggageStorage ? "隱藏行李寄存點" : "顯示行李寄存點"}
            >
              <Luggage className="w-4 h-4" />
            </button>
          )}
          
          <button
            onClick={onToggleSearch}
            className="p-2 bg-gradient-to-r from-pink-100 to-purple-100 hover:from-pink-200 hover:to-purple-200 rounded-lg text-pink-600 transition-all duration-200"
            title="搜尋地點"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MapHeader;
