import React from 'react';
import { MapPin, Clock, Star, Phone, CalendarPlus, Navigation, ExternalLink } from 'lucide-react';
import { type Place, PlaceUtils } from '../../types/Place';

interface PlaceCardProps {
  place: Place;
  onCenterMap?: (position: { lat: number; lng: number }) => void;
  onAddToEvents?: (place: Place) => void;
  className?: string;
  showActions?: boolean;
}

const PlaceCard: React.FC<PlaceCardProps> = ({
  place,
  onCenterMap,
  onAddToEvents,
  className = "",
  showActions = true
}) => {
  const handleCenterMap = () => {
    if (onCenterMap) {
      onCenterMap(place.position);
    }
  };

  const handleAddToEvents = () => {
    if (onAddToEvents) {
      onAddToEvents(place);
    }
  };


  const getOpeningStatus = () => {
    const isOpen = PlaceUtils.isCurrentlyOpen(place.openingHours);
    return {
      isOpen,
      text: isOpen ? '營業中' : '已關閉',
      color: isOpen ? 'text-green-600' : 'text-red-600'
    };
  };

  const openingStatus = getOpeningStatus();

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-300 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {place.name}
            </h3>
            <div className="flex items-center space-x-2 mb-2">
              {place.category && (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${PlaceUtils.getCategoryColor(place.category)}`}>
                  {PlaceUtils.getCategoryDisplayName(place.category)}
                </span>
              )}
              {place.priceLevel && (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                  {PlaceUtils.getPriceLevelDisplay(place.priceLevel)}
                </span>
              )}
              {place.distance && (
                <span className="px-2 py-1 bg-pink-100 text-pink-800 rounded-full text-xs font-medium">
                  {PlaceUtils.getDistanceDisplay(place.distance)}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {place.rating && (
              <div className="flex items-center space-x-1">
                <Star className="w-4 h-4 text-yellow-500 fill-current" />
                <span className="text-sm font-medium text-gray-700">
                  {place.rating.toFixed(1)}
                </span>
              </div>
            )}
            {place.website && (
              <a
                href={place.website}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-gray-400 hover:text-pink-500 transition-colors"
                title="Visit website"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Description */}
        {place.description && (
          <p className="text-sm text-gray-600 line-clamp-2">
            {place.description}
          </p>
        )}

        {/* Address */}
        <div className="flex items-start space-x-2 text-sm text-gray-600">
          <MapPin className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
          <span>{place.address || `${place.position.lat.toFixed(6)}, ${place.position.lng.toFixed(6)}`}</span>
        </div>

        {/* Opening Hours */}
        {place.openingHours && (
          <div className="flex items-center space-x-2 text-sm">
            <Clock className="w-4 h-4 text-green-500" />
            <span className={`font-medium ${openingStatus.color}`}>
              {openingStatus.text}
            </span>
          </div>
        )}

        {/* Phone */}
        {place.phone && (
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Phone className="w-4 h-4 text-pink-500" />
            <a href={`tel:${place.phone}`} className="hover:text-pink-600 transition-colors">
              {place.phone}
            </a>
          </div>
        )}

        {/* Amenities */}
        {place.amenities && place.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {place.amenities.slice(0, 3).map((amenity, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs"
              >
                {amenity}
              </span>
            ))}
            {place.amenities.length > 3 && (
              <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                +{place.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Photos */}
        {place.photos && place.photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {place.photos.slice(0, 3).map((photo, index) => (
              <img
                key={index}
                src={photo}
                alt={`${place.name} photo ${index + 1}`}
                className="w-full h-16 object-cover rounded-lg"
              />
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      {showActions && (
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <div className="flex space-x-2">
            {onCenterMap && (
              <button
                onClick={handleCenterMap}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors text-sm font-medium"
              >
                <Navigation className="w-4 h-4" />
                <span>定位</span>
              </button>
            )}
            {onAddToEvents && (
              <button
                onClick={handleAddToEvents}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>加入行程</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      {place.tags && place.tags.length > 0 && (
        <div className="px-4 py-2 bg-gray-100">
          <div className="flex flex-wrap gap-1">
            {place.tags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-white text-gray-600 rounded-full text-xs"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaceCard;
