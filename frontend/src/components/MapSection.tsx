import React, { useState } from 'react';
import { MapPin, Search, X, Star } from 'lucide-react';
import { mapSearchService } from '../services/mapSearchService';
import type { SearchResult } from '../services/mapSearchService';

interface PlannedEvent {
  id: string;
  name: string;
  title?: string;
  location: string;
  startTime: string;
  endTime: string;
  coordinates?: {
    x: number;
    y: number;
  };
  sequenceNumber?: number;
}

interface MapSectionProps {
  isMinimized?: boolean;
  className?: string;
  events?: PlannedEvent[];
  onAddEvent?: (eventData: any) => void;
}

const MapSection: React.FC<MapSectionProps> = ({ 
  className = "",
  events = [],
  onAddEvent
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Filter events with coordinates and sort by sequence number
  const eventsWithCoordinates = events
    .filter(event => event.coordinates && event.sequenceNumber)
    .sort((a, b) => (a.sequenceNumber || 0) - (b.sequenceNumber || 0));

  // Generate Google Maps URL with markers
  const generateMapUrl = () => {
    if (eventsWithCoordinates.length === 0) {
      // Show Hong Kong map by default
      return "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3691.4!2d114.1694!3d22.3193!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x340400c2c4b8b8b8%3A0x8b8b8b8b8b8b8b8b!2sHong%20Kong!5e0!3m2!1sen!2shk!4v1234567890";
    }

    // Create markers for each event (for future use)
    // const markers = eventsWithCoordinates.map((event) => {
    //   const { x, y } = event.coordinates!;
    //   return `&markers=color:red%7Clabel:${event.sequenceNumber}%7C${y},${x}`;
    // }).join('');

    // Create waypoints for route
    const waypoints = eventsWithCoordinates
      .slice(1, -1) // Exclude first and last points
      .map(event => `${event.coordinates!.y},${event.coordinates!.x}`)
      .join('|');

    const origin = eventsWithCoordinates[0];
    const destination = eventsWithCoordinates[eventsWithCoordinates.length - 1];
    
    let mapUrl = `https://www.google.com/maps/embed/v1/directions?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dOWWgUjJqF4j0&origin=${origin.coordinates!.y},${origin.coordinates!.x}&destination=${destination.coordinates!.y},${destination.coordinates!.x}`;
    
    if (waypoints) {
      mapUrl += `&waypoints=${waypoints}`;
    }

    return mapUrl;
  };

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

  // Handle search result selection
  const handleSelectResult = (result: any) => {
    // Update map to show the selected location
    const { lat, lng } = result.geometry.location;
    const newMapUrl = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3691.4!2d${lng}!3d${lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x340400c2c4b8b8b8%3A0x8b8b8b8b8b8b8b8b!2s${encodeURIComponent(result.name)}!5e0!3m2!1sen!2shk!4v1234567890`;
    
    // Update the iframe src (this would need to be handled differently in a real implementation)
    const iframe = document.querySelector('iframe[title="Hong Kong AI Itinerary Map"]') as HTMLIFrameElement;
    if (iframe) {
      iframe.src = newMapUrl;
    }
    
    setIsSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
  };
  return (
    <div className={`bg-white/90 backdrop-blur-md rounded-xl shadow-xl border border-pink-100 flex flex-col ${className}`}>
      {/* Map Header */}
      <div className="p-4 border-b border-pink-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-5 h-5 text-pink-500" />
            <h2 className="text-lg font-semibold text-gray-800">地圖與路線</h2>
          </div>
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="p-2 bg-gradient-to-r from-pink-100 to-purple-100 hover:from-pink-200 hover:to-purple-200 rounded-lg text-pink-600 transition-all duration-200"
            title="搜尋地點"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
        
        {/* Search Bar */}
        {isSearchOpen && (
          <div className="mt-3 space-y-2">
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
                onClick={() => {
                  setIsSearchOpen(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="max-h-48 overflow-y-auto bg-white rounded-lg border border-pink-100 shadow-sm">
                {searchResults.map((result, index) => (
                  <button
                    key={result.place_id || index}
                    onClick={() => handleSelectResult(result)}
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
                            onAddEvent({
                              name: result.name,
                              location: result.formatted_address,
                              coordinates: {
                                x: result.geometry.location.lng,
                                y: result.geometry.location.lat
                              },
                              startTime: '12:00',
                              endTime: '13:00',
                              event_type: 'general',
                              category: result.types?.[0] || 'general'
                            });
                            setIsSearchOpen(false);
                            setSearchQuery('');
                            setSearchResults([]);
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

      {/* Map Content */}
      <div className="flex-1 p-4">
        <div className="h-full bg-gray-100 rounded-lg relative overflow-hidden">
          {/* Event List Overlay - Only show if there are events with coordinates */}
          {eventsWithCoordinates.length > 0 && (
            <div className="absolute top-2 left-2 z-10 bg-white/90 backdrop-blur-sm rounded-lg p-2 max-w-xs">
              <div className="text-xs font-medium text-gray-700 mb-1">行程路線</div>
              <div className="space-y-1">
                {eventsWithCoordinates.map((event) => (
                  <div key={event.id} className="flex items-center space-x-2 text-xs">
                    <div className="w-5 h-5 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                      {event.sequenceNumber}
                    </div>
                    <span className="truncate">{event.title || event.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Map iframe - Always show */}
          <iframe
            src={generateMapUrl()}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0"
            title="Hong Kong AI Itinerary Map"
          />
        </div>
      </div>

    </div>
  );
};

export default MapSection;
