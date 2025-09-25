import React from 'react';
import { Calendar, MapPin, Clock, DollarSign, ExternalLink, CalendarPlus, Edit, Trash2, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface EventData {
  event_id?: string;
  event_name: string;
  event_type: string;
  date_start: string;
  date_end?: string;
  time_start?: string;
  time_end?: string;
  location: string;
  price: number;
  directions?: string;
  url?: string;
  description?: string;
  created_at?: string;
  // Optional coordinates for map integrations (x: lat, y: lng to match app)
  coordinates?: {
    x: number;
    y: number;
  };
}

interface EventCardProps {
  event: EventData;
  onAddToSchedule?: (event: EventData) => void;
  onAddToList?: (event: EventData) => void;
  onEditEvent?: (event: EventData) => void;
  onDeleteEvent?: (event: EventData) => void;
  className?: string;
  showActions?: boolean;
}

const EventCard: React.FC<EventCardProps> = ({
  event,
  onAddToSchedule,
  onEditEvent,
  onDeleteEvent,
  className = "",
  showActions = true
}) => {
  const { t } = useTranslation();
  const formatDate = (dateString: string) => {
    try {
      // Handle YYYY/MM/DD format from backend
      if (dateString.includes('/')) {
        const [year, month, day] = dateString.split('/');
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return date.toLocaleDateString('en-US', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      } else {
        // Handle other date formats
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }
    } catch {
      return dateString;
    }
  };

  const formatTime = (timeString: string) => {
    try {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minutes} ${ampm}`;
    } catch {
      return timeString;
    }
  };

  const formatPrice = (price: number) => {
    if (price === 0) return t('common.free');
    return `HKD ${price.toFixed(2)}`;
  };

  const getEventTypeColor = (eventType: string) => {
    const colors: { [key: string]: string } = {
      cultural: 'bg-purple-100 text-purple-800',
      music: 'bg-pink-100 text-pink-800',
      sports: 'bg-green-100 text-green-800',
      food: 'bg-orange-100 text-orange-800',
      art: 'bg-pink-100 text-pink-800',
      family: 'bg-yellow-100 text-yellow-800',
      business: 'bg-gray-100 text-gray-800',
      educational: 'bg-indigo-100 text-indigo-800',
      entertainment: 'bg-red-100 text-red-800'
    };
    return colors[eventType.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  const getWeatherRisk = (event: EventData): { level: string; color: string; text: string } => {
    // Determine if it's an outdoor event
    const outdoorEventTypes = ['sports', 'outdoor', 'nature', 'hiking', 'beach', 'park', 'music'];
    const isOutdoor = outdoorEventTypes.includes(event.event_type.toLowerCase());
    
    if (!isOutdoor) {
      return { level: 'low', color: 'text-green-600', text: t('eventCard.weatherRiskLow') };
    }
    
    // For outdoor events, we would need weather data
    // For now, return a default based on event type
    if (event.event_type.toLowerCase() === 'sports') {
      return { level: 'medium', color: 'text-yellow-600', text: t('eventCard.weatherRiskMedium') };
    }
    
    return { level: 'low', color: 'text-green-600', text: t('eventCard.weatherRiskLow') };
  };

  const getEventIcon = () => {
    // Return default place icon if no specific icon
    return <Home className="w-6 h-6 text-gray-400" />;
  };

  const handleAddToSchedule = () => {
    if (onAddToSchedule) {
      onAddToSchedule(event);
    }
  };


  const handleEditEvent = () => {
    if (onEditEvent) {
      onEditEvent(event);
    }
  };

  const handleDeleteEvent = () => {
    if (onDeleteEvent) {
      onDeleteEvent(event);
    }
  };

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-300 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            {/* Event Icon */}
            <div className="flex-shrink-0">
              {getEventIcon()}
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                {event.event_name}
              </h3>
              <div className="flex items-center space-x-2 mb-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEventTypeColor(event.event_type)}`}>
                  {event.event_type.charAt(0).toUpperCase() + event.event_type.slice(1)}
                </span>
                {event.event_id && (
                  <span className="text-xs text-gray-500">
                    ID: {event.event_id}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {showActions && (
              <>
                {onEditEvent && (
                  <button
                    onClick={handleEditEvent}
                    className="p-2 text-gray-400 hover:text-orange-500 transition-colors"
                    title="Edit event"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}
                {onDeleteEvent && (
                  <button
                    onClick={handleDeleteEvent}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                    title="Delete event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
            {event.url && (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-gray-400 hover:text-pink-500 transition-colors"
                title="Visit event website"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Event Details */}
      <div className="p-4 space-y-3">
        {/* Date and Time */}
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4 text-pink-500" />
          <span>{formatDate(event.date_start)}</span>
          {event.date_end && event.date_end !== event.date_start && (
            <span> - {formatDate(event.date_end)}</span>
          )}
        </div>

        {event.time_start && (
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Clock className="w-4 h-4 text-green-500" />
            <span>{formatTime(event.time_start)}</span>
            {event.time_end && (
              <span> - {formatTime(event.time_end)}</span>
            )}
          </div>
        )}

        {/* Location */}
        <div className="flex items-start space-x-2 text-sm text-gray-600">
          <MapPin className="w-4 h-4 text-red-500 mt-0.5" />
          <span>{event.location}</span>
        </div>

        {/* Price */}
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <DollarSign className="w-4 h-4 text-yellow-500" />
          <span className="font-medium">{formatPrice(event.price)}</span>
        </div>

        {/* Weather Risk */}
        <div className="flex items-center space-x-2 text-sm">
          <span className={`font-medium ${getWeatherRisk(event).color}`}>
            {getWeatherRisk(event).text}
          </span>
        </div>

        {/* Directions */}
        {event.directions && (
          <div className="text-sm text-gray-600">
            <p className="font-medium text-gray-700 mb-1">Directions:</p>
            <p className="text-gray-600">{event.directions}</p>
          </div>
        )}

        {/* Description */}
        {event.description && (
          <div className="text-sm text-gray-600">
            <p className="font-medium text-gray-700 mb-1">Description:</p>
            <p className="text-gray-600">{event.description}</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="p-4 border-t border-gray-100 bg-gray-50">
        <div className="flex justify-center">
          <button
            onClick={handleAddToSchedule}
            className="flex items-center justify-center space-x-2 px-6 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors text-sm font-medium"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{t('eventCard.addToSchedule')}</span>
          </button>
        </div>
      </div>

      {/* Footer */}
      {event.created_at && (
        <div className="px-4 py-2 bg-gray-100 text-xs text-gray-500 text-center">
          Created: {new Date(event.created_at).toLocaleString()}
        </div>
      )}
    </div>
  );
};

export default EventCard;
