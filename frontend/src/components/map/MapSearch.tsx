import React, { useState } from 'react';
import { X, Star } from 'lucide-react';
import { mapSearchService } from '../../services/mapSearchService';
import type { SearchResult } from '../../services/mapSearchService';

export interface MapSearchProps {
  isOpen: boolean;
  onToggle: () => void;
  onSelectResult: (result: SearchResult) => void;
  onHoverResult: (result: SearchResult | null) => void;
  onAddEvent?: (eventData: any) => void;
  className?: string;
}

export const MapSearch: React.FC<MapSearchProps> = ({
  isOpen,
  onToggle,
  onSelectResult,
  onHoverResult,
  onAddEvent,
  className = ""
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Search for locations using Google Places API
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await mapSearchService.searchPlaces(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle search result selection (only center map, don't add to events)
  const handleSelectResult = (result: SearchResult) => {
    onSelectResult(result);
    // Don't close search or clear results - just center the map
  };

  // Handle search result hover
  const handleHoverResult = (result: SearchResult | null) => {
    onHoverResult(result);
  };

  // Handle close search
  const handleCloseSearch = () => {
    onToggle();
    setSearchQuery('');
    setSearchResults([]);
    onHoverResult(null);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Search Bar */}
      {isOpen && (
        <div className="space-y-3">
          <div className="flex space-x-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜尋地點..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            />
            <button
              onClick={handleSearch}
              disabled={!searchQuery.trim() || isSearching}
              className="px-3 py-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm rounded-lg hover:from-pink-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isSearching ? '搜尋中...' : '搜尋'}
            </button>
            <button
              onClick={handleCloseSearch}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="max-h-48 overflow-y-auto bg-white rounded-lg border border-pink-100 shadow-sm mt-2">
              {searchResults.map((result, index) => (
                <button
                  key={result.place_id || index}
                  onClick={() => handleSelectResult(result)}
                  onMouseEnter={() => handleHoverResult(result)}
                  onMouseLeave={() => handleHoverResult(null)}
                  className="w-full px-3 py-3 text-left text-sm hover:bg-pink-50 transition-colors border-b border-pink-50 last:border-b-0"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-800 truncate">{result.name}</div>
                      <div className="text-xs text-gray-500 mt-1">{result.formatted_address}</div>
                      {result.types && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {result.types.slice(0, 2).map((type, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 bg-pink-100 text-pink-600 text-xs rounded"
                            >
                              {type.replace(/_/g, ' ')}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 ml-2">
                      {result.rating && (
                        <div className="flex items-center space-x-1">
                          <Star className="w-3 h-3 text-yellow-400 fill-current" />
                          <span className="text-xs text-gray-600">{result.rating.toFixed(1)}</span>
                        </div>
                      )}
                      {result.price_level && (
                        <div className="text-xs text-gray-500">
                          {'$'.repeat(result.price_level)}
                        </div>
                      )}
                    </div>
                  </div>
                  {onAddEvent && (
                    <div className="mt-2 pt-2 border-t border-pink-100">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          
                          // Add to events
                          onAddEvent({
                            name: result.name,
                            location: result.formatted_address,
                            coordinates: {
                              x: result.geometry.location.lat,
                              y: result.geometry.location.lng
                            },
                            startTime: '12:00',
                            endTime: '13:00',
                            event_type: 'general',
                            category: result.types?.[0] || 'general'
                          });
                          
                          // Close search and clear results
                          handleCloseSearch();
                        }}
                        className="w-full px-2 py-1 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs rounded hover:from-pink-600 hover:to-purple-700 transition-all duration-200"
                      >
                        添加為活動
                      </button>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MapSearch;
