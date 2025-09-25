import React from 'react';
import { useTranslation } from 'react-i18next';

export interface PlannedEvent {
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

export interface EventListOverlayProps {
  events: PlannedEvent[];
  selectedEventId: string | null;
  onEventClick: (eventId: string) => void;
  className?: string;
}

export const EventListOverlay: React.FC<EventListOverlayProps> = ({
  events,
  selectedEventId,
  onEventClick,
  className = ""
}) => {
  const { t } = useTranslation();
  // Filter events with coordinates and sort by sequence number
  const eventsWithCoordinates = events
    .filter(event => event.coordinates && event.sequenceNumber)
    .sort((a, b) => (a.sequenceNumber || 0) - (b.sequenceNumber || 0));

  if (eventsWithCoordinates.length === 0) {
    return null;
  }

  return (
    <div className={`absolute top-2 left-2 z-10 bg-white/90 backdrop-blur-sm rounded-lg p-2 max-w-xs ${className}`}>
      <div className="text-xs font-medium text-gray-700 mb-1">{t('itinerary.route')}</div>
      <div className="space-y-1">
        {eventsWithCoordinates.map((event) => (
          <div 
            key={event.id} 
            className={`flex items-center space-x-2 text-xs cursor-pointer p-1 rounded transition-colors ${
              selectedEventId === event.id 
                ? 'bg-pink-100 border border-pink-300' 
                : 'hover:bg-gray-100'
            }`}
            onClick={() => onEventClick(event.id)}
            title={`Click to focus on ${event.title || event.name}`}
          >
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white font-bold text-xs ${
              selectedEventId === event.id 
                ? 'bg-pink-500' 
                : 'bg-gradient-to-r from-pink-500 to-purple-600'
            }`}>
              {event.sequenceNumber}
            </div>
            <span className="truncate">{event.title || event.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventListOverlay;



