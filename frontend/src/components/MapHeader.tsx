import React from 'react';
import { MapPin, Search, Route } from 'lucide-react';

export interface MapHeaderProps {
  title?: string;
  onToggleSearch: () => void;
  showRoute?: boolean;
  onToggleRoute?: () => void;
  className?: string;
}

export const MapHeader: React.FC<MapHeaderProps> = ({
  title = "地圖與路線",
  onToggleSearch,
  showRoute = false,
  onToggleRoute,
  className = ""
}) => {
  return (
    <div className={`p-4 border-b border-pink-100 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <MapPin className="w-5 h-5 text-pink-500" />
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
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
