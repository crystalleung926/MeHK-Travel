import React, { useState } from 'react';
import type { Event } from '../../models/Event';

interface EventSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: Event[];
  onEventsSelected: (selectedEventIds: string[]) => void;
  title?: string;
}

const EventSelectionModal: React.FC<EventSelectionModalProps> = ({
  isOpen,
  onClose,
  events,
  onEventsSelected,
  title = "Select Events for Your Itinerary"
}) => {
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [additionalPreferences, setAdditionalPreferences] = useState('');

  const handleEventToggle = (eventId: string) => {
    setSelectedEvents(prev => 
      prev.includes(eventId) 
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  };

  const handleSubmit = () => {
    if (selectedEvents.length === 0) {
      alert('Please select at least one event');
      return;
    }
    
    onEventsSelected(selectedEvents);
    setSelectedEvents([]);
    setAdditionalPreferences('');
    onClose();
  };

  const handleCancel = () => {
    setSelectedEvents([]);
    setAdditionalPreferences('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">
            🎉 {title}
          </h2>
          <button
            onClick={handleCancel}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        <p className="text-gray-600 mb-6">
          Please select what you are interested in and would like to put in your plan:
        </p>

        <div className="space-y-4 mb-6">
          {events.map((event, index) => (
            <div
              key={event.id || index}
              className={`border rounded-lg p-4 cursor-pointer transition-all ${
                selectedEvents.includes(event.id || `event_${index}`)
                  ? 'border-pink-500 bg-pink-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleEventToggle(event.id || `event_${index}`)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <input
                      type="checkbox"
                      checked={selectedEvents.includes(event.id || `event_${index}`)}
                      onChange={() => handleEventToggle(event.id || `event_${index}`)}
                      className="w-4 h-4 text-pink-600 rounded"
                    />
                    <h3 className="text-lg font-semibold text-gray-800">
                      {event.name}
                    </h3>
                    <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                      {event.event_type?.replace('_', ' ').toUpperCase() || 'GENERAL'}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 space-y-1">
                    {event.date && (
                      <div className="flex items-center space-x-1">
                        <span>📅</span>
                        <span>{event.date}</span>
                        {event.time && <span>at {event.time}</span>}
                      </div>
                    )}
                    {event.location && (
                      <div className="flex items-center space-x-1">
                        <span>📍</span>
                        <span>{event.location}</span>
                      </div>
                    )}
                    {event.price && (
                      <div className="flex items-center space-x-1">
                        <span>💰</span>
                        <span>{event.price}</span>
                      </div>
                    )}
                  </div>
                  
                  {event.description && (
                    <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                      {event.description}
                    </p>
                  )}
                </div>
                
                {event.url && (
                  <a
                    href={event.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-4 text-pink-600 hover:text-pink-800 text-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View Details →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Additional Preferences (Optional)
          </label>
          <textarea
            value={additionalPreferences}
            onChange={(e) => setAdditionalPreferences(e.target.value)}
            placeholder="Any specific preferences for your itinerary? (e.g., preferred times, budget range, group size)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            rows={3}
          />
        </div>

        <div className="flex justify-end space-x-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={selectedEvents.length === 0}
            className={`px-6 py-2 rounded-lg font-medium ${
              selectedEvents.length === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-pink-600 text-white hover:bg-pink-700'
            }`}
          >
            Create Itinerary ({selectedEvents.length} selected)
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventSelectionModal;
