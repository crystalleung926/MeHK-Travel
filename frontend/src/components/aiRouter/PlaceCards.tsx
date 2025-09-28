import React, { useEffect } from 'react';
import { MapPin, Navigation, Clock, Star } from 'lucide-react';
import { useRouterMapStore } from '../../stores/routerMapStore';
import { useAIRouterStore } from '../../stores/aiRouterStore';

interface Place {
  id?: string;
  place_id?: string; // Google Places ID
  name: string;
  event_name?: string; // For events
  location?: { lat: number; lng: number };
  coordinates?: { lat: number; lng: number }; // Alternative location field
  latitude?: number; // Direct latitude field from backend
  longitude?: number; // Direct longitude field from backend
  description?: string;
  event_description?: string; // For events
  distance?: number;
  type?: string;
  place_type?: string; // Backend field name
  event_type?: string; // For events
  rating?: number;
  openingHours?: string;
  open_now?: boolean; // Google Places field
  phone?: string; // Google Places field
  website?: string; // Google Places field
  address?: string; // Google Places field
  date?: string; // For events
  time?: string; // For events
  venue?: string; // For events
}

interface PlaceCardsProps {
  places: Place[];
  className?: string;
}

const PlaceCards: React.FC<PlaceCardsProps> = ({ places, className = '' }) => {
  const { addMarker, fitBounds, calculateRoute } = useRouterMapStore();
  const { currentLocation } = useAIRouterStore();

  // Helper function to get location from place object
  const getPlaceLocation = (place: Place): { lat: number; lng: number } | null => {
    // Try different location formats
    if (place.location?.lat && place.location?.lng) {
      return place.location;
    }
    if (place.coordinates?.lat && place.coordinates?.lng) {
      return place.coordinates;
    }
    if (place.latitude && place.longitude) {
      return { lat: place.latitude, lng: place.longitude };
    }
    return null;
  };

  // Auto-show first card on map if no route is currently displayed
  useEffect(() => {
    if (places && places.length > 0) {
      // Simple check: if we don't have a current location or if this is the first interaction
      // we'll auto-show the first place. This avoids complex route checking.
      const firstPlace = places[0];
      const location = getPlaceLocation(firstPlace);
      
      if (location) {
        console.log('🗺️ Auto-showing first place on map:', firstPlace.name || firstPlace.event_name);
        addMarker({
          id: firstPlace.id || firstPlace.place_id || 'auto-first-place',
          position: location,
          title: firstPlace.name || firstPlace.event_name || 'Location',
          icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
        });
        fitBounds([location]);
      }
    }
  }, [places]); // Remove addMarker and fitBounds from dependencies to prevent infinite loop

  // Early return after all hooks have been called
  if (!places || places.length === 0) {
    return null;
  }

  const handleShowOnMap = (place: Place, index: number) => {
    const location = getPlaceLocation(place);
    if (location) {
      addMarker({
        id: place.id || place.place_id || `place-${index}`,
        position: location,
        title: place.name || place.event_name || 'Location',
        icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
      });
      fitBounds([location]);
    }
  };

  const handleNavigate = async (place: Place) => {
    const location = getPlaceLocation(place);
    if (location && currentLocation) {
      await calculateRoute([currentLocation, location]);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="text-xs font-medium text-gray-500 mb-2">Suggested Places</div>
      {places.map((place, idx) => {
        const location = getPlaceLocation(place);
        return (
        <div
          key={`${place.id || place.place_id || place.name}-${idx}`}
          className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow"
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-800 line-clamp-1">
                  {place.name || place.event_name}
                </h3>
                {place.rating && (
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-current" />
                    <span className="text-xs text-gray-600">{place.rating}</span>
                  </div>
                )}
              </div>
              
              {/* Type, Distance, Date/Time */}
              <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                {(place.type || place.place_type || place.event_type) && (
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-full">
                    {place.type || place.place_type || place.event_type}
                  </span>
                )}
                {place.distance && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{Math.round(place.distance)}m away</span>
                  </div>
                )}
                {place.open_now !== undefined && (
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    place.open_now 
                      ? 'bg-green-50 text-green-700' 
                      : 'bg-red-50 text-red-700'
                  }`}>
                    {place.open_now ? 'Open Now' : 'Closed'}
                  </span>
                )}
                {place.date && (
                  <span className="text-gray-600">{place.date}</span>
                )}
                {place.time && (
                  <span className="text-gray-600">{place.time}</span>
                )}
              </div>
              
              {/* Address for places */}
              {place.address && (
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  <span>{place.address}</span>
                </div>
              )}
              
              {/* Venue for events */}
              {place.venue && (
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  <span>{place.venue}</span>
                </div>
              )}
              
              {/* Phone for places */}
              {place.phone && (
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                  <span>📞 {place.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {(place.description || place.event_description) && (
            <p className="text-xs text-gray-600 mb-3 line-clamp-2">
              {place.description || place.event_description}
            </p>
          )}

          {/* Opening Hours */}
          {place.openingHours && (
            <div className="flex items-center gap-1 mb-3 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              <span>{place.openingHours}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              className="flex items-center gap-1 text-xs px-3 py-2 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => handleShowOnMap(place, idx)}
              disabled={!location}
            >
              <MapPin className="w-3 h-3" />
              Show on Map
            </button>
            
            <button
              className="flex items-center gap-1 text-xs px-3 py-2 rounded-md bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => handleNavigate(place)}
              disabled={!location || !currentLocation}
            >
              <Navigation className="w-3 h-3" />
              Navigate
            </button>
            
            {/* Website button */}
            {place.website && (
              <button
                className="flex items-center gap-1 text-xs px-3 py-2 rounded-md bg-green-50 text-green-700 hover:bg-green-100 transition-colors"
                onClick={() => window.open(place.website, '_blank')}
              >
                🌐 Website
              </button>
            )}
          </div>
        </div>
        );
      })}
    </div>
  );
};

export default PlaceCards;
