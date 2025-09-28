import React, { useState, useRef, useEffect } from 'react';
import { Calendar, Plus, Edit, Trash2, MapPin, X } from 'lucide-react';
import { useScheduleStore } from '../../stores/scheduleStore';
import { useWeatherStore } from '../../stores/weatherStore';
import { useUIStore } from '../../stores/uiStore';
import EventModal from './EventModal';
import { type EventFormData } from '../../stores/eventModalStore';



interface MobileEventsSectionProps {
  isBottomSheetOpen: boolean;
  onToggleBottomSheet: () => void;
  onOpenEventModal: () => void;
}

const MobileEventsSection: React.FC<MobileEventsSectionProps> = ({
  onToggleBottomSheet,
  onOpenEventModal
}) => {
  // Get schedule state from scheduleStore
  const {
    startDate,
    endDate,
    currentDay,
    totalDays,
    getCurrentDate,
    getEventsForCurrentDay,
    setDateRange,
    setCurrentDay,
    updatePlannedEvent,
    removePlannedEvent
  } = useScheduleStore();

  // Get weather state from weatherStore
  const {
    weatherData,
    fetchWeatherData,
    getCachedWeatherData
  } = useWeatherStore();

  // Fetch weather data when current day changes (with caching)
  useEffect(() => {
    const currentDate = getCurrentDate();
    
    // Check if we have cached data first
    const cachedData = getCachedWeatherData(currentDate);
    if (cachedData) {
     
      return;
    }
    
    // Only fetch if not cached
    fetchWeatherData(currentDate);
  }, [currentDay, getCurrentDate, fetchWeatherData, getCachedWeatherData]);

  // Get UI state from uiStore
  const { isBottomSheetOpen: isOpen } = useUIStore();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Internal event handlers
  const onEditEvent = (eventId: string) => {
    const event = getEventsForCurrentDay().find(e => e.id === eventId);
    if (event) {
      // Convert PlannedEvent to EventFormData
      const initialData: EventFormData = {
        name: event.name || event.title || '',
        description: event.description || '',
        location: event.location || '',
        startTime: event.startTime || '09:00',
        endTime: event.endTime || '10:00',
        price: event.price?.toString() || '0',
        event_type: event.event_type || 'general',
        category: event.category || 'general',
        url: event.url || '',
        image: event.image || '',
        isFree: event.isFree || false,
        isOutdoor: event.isOutdoor || false,
        isIndoor: event.isIndoor || false,
        coordinates: event.coordinates
      };
      // Store both the event and the initial data
      setEditingEvent({ event, initialData });
      setIsEditModalOpen(true);
    }
  };

  const onDeleteEvent = (eventId: string) => {
    removePlannedEvent(eventId);
  };

  const handleSaveEdit = (formData: EventFormData) => {
    if (editingEvent && editingEvent.event && editingEvent.event.id) {
      updatePlannedEvent(editingEvent.event.id, {
        name: formData.name,
        description: formData.description,
        location: formData.location,
        startTime: formData.startTime,
        endTime: formData.endTime,
        price: formData.price,
        event_type: formData.event_type,
        category: formData.category,
        url: formData.url,
        image: formData.image,
        isFree: formData.isFree,
        isOutdoor: formData.isOutdoor,
        isIndoor: formData.isIndoor,
        coordinates: formData.coordinates
      });
    }
    setIsEditModalOpen(false);
    setEditingEvent(null);
  };

  // Weather utility functions
  const onGetWeatherIcon = (isIndoor: boolean) => {
    if (isIndoor) {
      return <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs">🏠</div>;
    }
    
    // Check if weatherData exists and has condition property
    if (!weatherData || !weatherData.condition) {
      return <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs">🌤️</div>;
    }
    
    const condition = weatherData.condition.toLowerCase();
    if (condition.includes('sunny') || condition.includes('clear')) {
      return <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center text-white text-xs">☀️</div>;
    } else if (condition.includes('cloud')) {
      return <div className="w-6 h-6 bg-gray-500 rounded-full flex items-center justify-center text-white text-xs">☁️</div>;
    } else if (condition.includes('rain')) {
      return <div className="w-6 h-6 bg-pink-500 rounded-full flex items-center justify-center text-white text-xs">🌧️</div>;
    } else {
      return <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs">🌤️</div>;
    }
  };

  const onGetWeatherRiskColor = (weatherRisk: 'low' | 'medium' | 'high') => {
    switch (weatherRisk) {
      case 'low': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };



  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditingEvent(null);
  };

  return (
    <div 
      ref={sheetRef}
      className={`fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl transform transition-transform duration-300 z-30 ${
        isOpen ? 'translate-y-0' : 'translate-y-full'
      } h-[70vh] flex flex-col`}
    >
      {/* Close Button */}
      <div className="flex justify-end p-3 border-b border-gray-100">
        <button
          onClick={onToggleBottomSheet}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Sheet Content */}
      <div className="flex flex-col h-full">
        {/* Events Section */}
        <div className="p-4 border-b border-pink-100 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">行程</h2>
            <button
              onClick={onOpenEventModal}
              className="p-2 bg-gradient-to-r from-pink-100 to-purple-100 hover:from-pink-200 hover:to-purple-200 rounded-lg text-pink-600 transition-all duration-200"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          
          {/* Date Range Inputs for Mobile */}
          <div className="mb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">開始日期</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setDateRange(e.target.value, endDate)}
                  className="w-full px-3 py-2 rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">結束日期</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setDateRange(startDate, e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
            
            {/* Day Tabs for Mobile */}
            <div className="flex space-x-1 overflow-x-auto">
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => (
                <button
                  key={day}
                  onClick={() => setCurrentDay(day)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                    currentDay === day
                      ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-lg'
                      : 'bg-white text-gray-600 hover:bg-pink-50 border border-pink-200'
                  }`}
                >
                  第 {day} 天
                </button>
              ))}
            </div>
          </div>
          
          {/* Events List Container */}
          <div className="flex-1 overflow-y-auto">
            <div className="space-y-3 p-4">
            {getEventsForCurrentDay().length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <Calendar className="w-8 h-8 text-pink-300 mx-auto mb-2" />
                <p className="text-sm">第 {currentDay} 天暫無安排</p>
                <p className="text-xs text-gray-400 mt-1">點擊 + 按鈕添加活動</p>
              </div>
            ) : (
              getEventsForCurrentDay().map((event) => (
                <div key={event.id} className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg p-3 hover:from-pink-100 hover:to-purple-100 transition-all duration-200 border border-pink-100">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <div className="text-xs font-medium text-gray-600">
                              {event.startTime} - {event.endTime}
                            </div>
                            {event.sequenceNumber && (
                              <div className="w-6 h-6 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                {event.sequenceNumber}
                              </div>
                            )}
                            {onGetWeatherIcon(event.isIndoor)}
                          </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={() => onEditEvent(event.id)}
                        className="p-1 text-orange-500 hover:bg-orange-100 rounded transition-colors"
                      >
                        <Edit className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => onDeleteEvent(event.id)}
                        className="p-1 text-gray-500 hover:bg-gray-200 rounded transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <img
                      src={event.image}
                      alt={event.title || event.name}
                      className="w-12 h-12 rounded-lg object-cover shadow-sm"
                    />
                    <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-900 text-sm truncate">{event.title || event.name}</h3>
                      <div className="flex items-center text-xs text-gray-600 mt-1">
                        <MapPin className="w-3 h-3 mr-1 text-pink-500 flex-shrink-0" />
                        <span className="truncate">{event.location}</span>
                        {event.coordinates && (
                          <span className="ml-2 px-1.5 py-0.5 bg-green-100 text-green-600 text-xs rounded-full">
                            地圖
                          </span>
                        )}
                      </div>
                      <div className={`text-xs mt-1 ${onGetWeatherRiskColor(event.weatherRisk)}`}>
                        天氣風險: {event.weatherRisk === 'low' ? '低' : event.weatherRisk === 'medium' ? '中' : '高'}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Event Modal */}
      {isEditModalOpen && editingEvent && (
        <EventModal
          isOpen={isEditModalOpen}
          onClose={handleCloseEditModal}
          onSave={handleSaveEdit}
          selectedDate={editingEvent.event.date}
          existingEvents={getEventsForCurrentDay().filter(e => e.id !== editingEvent.event.id)}
          initialEventData={editingEvent.initialData}
        />
      )}
    </div>
  );
};

export default MobileEventsSection;
