import React, { useState, useRef } from 'react';
import { Calendar, Plus, Edit, Trash2, MapPin } from 'lucide-react';
import WeatherCard from './WeatherCard';

interface PlannedEvent {
  id: string;
  name: string;
  title?: string;
  description: string;
  location: string;
  date: string;
  time?: string;
  price: string;
  event_type: string;
  category?: string;
  url?: string;
  image?: string;
  isFree?: boolean;
  isOutdoor?: boolean;
  startTime: string;
  endTime: string;
  weatherRisk: 'low' | 'medium' | 'high';
  isIndoor: boolean;
  coordinates?: {
    x: number;
    y: number;
  };
  sequenceNumber?: number;
}

interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  warning?: {
    type: string;
    message: string;
  };
}

interface MobileEventsSectionProps {
  // State
  isOpen: boolean;
  startDate: string;
  endDate: string;
  currentDay: number;
  totalDays: number;
  weatherData: WeatherData;
  isWeatherLoading: boolean;
  weatherError: string | null;
  // Actions
  onSetDateRange: (startDate: string, endDate: string) => void;
  onSetCurrentDay: (day: number) => void;
  onOpenEventModal: () => void;
  onEditEvent: (eventId: string, eventData?: any) => void;
  onDeleteEvent: (eventId: string) => void;
  onFetchWeatherData: () => void;
  onGetCurrentDate: () => string;
  onGetEventsForCurrentDay: () => PlannedEvent[];
  onGetWeatherIcon: (isIndoor: boolean) => React.ReactNode;
  onGetWeatherRiskColor: (weatherRisk: 'low' | 'medium' | 'high') => string;
  onClose: () => void;
}

const MobileEventsSection: React.FC<MobileEventsSectionProps> = ({
  isOpen,
  startDate,
  endDate,
  currentDay,
  totalDays,
  weatherData,
  isWeatherLoading,
  weatherError,
  onSetDateRange,
  onSetCurrentDay,
  onOpenEventModal,
  onEditEvent,
  onDeleteEvent,
  onFetchWeatherData,
  onGetCurrentDate,
  onGetEventsForCurrentDay,
  onGetWeatherIcon,
  onGetWeatherRiskColor,
  onClose
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [sheetHeight, setSheetHeight] = useState<'collapsed' | 'partial' | 'fullscreen'>('partial');
  const sheetRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const currentYRef = useRef(0);

  const handleStart = (clientY: number) => {
    isDraggingRef.current = true;
    startYRef.current = clientY;
    currentYRef.current = clientY;
    setIsDragging(true);
  };

  const handleMove = (clientY: number) => {
    if (!isDraggingRef.current) return;
    
    const deltaY = clientY - startYRef.current;
    currentYRef.current = clientY;
    
    if (sheetRef.current) {
      // Calculate viewport height for full screen calculations
      const viewportHeight = window.innerHeight;
      const maxUpward = -viewportHeight * 0.6; // Allow dragging up to 60% of screen height
      const maxDownward = 100; // Maximum downward drag before closing
      
      const clampedDeltaY = Math.max(maxUpward, Math.min(deltaY, maxDownward));
      sheetRef.current.style.transform = `translateY(${clampedDeltaY}px)`;
    }
  };

  const handleEnd = () => {
    if (!isDraggingRef.current) return;
    
    const deltaY = currentYRef.current - startYRef.current;
    const viewportHeight = window.innerHeight;
    
    if (sheetRef.current) {
      sheetRef.current.style.transition = 'transform 0.3s ease-out';
      
      // Determine new state based on drag distance
      if (deltaY > 30) {
        // Dragged down more than 30px - close the sheet
        onClose();
      } else if (deltaY < -viewportHeight * 0.3) {
        // Dragged up more than 30% of screen height - go fullscreen
        setSheetHeight('fullscreen');
        sheetRef.current.style.transform = `translateY(-${viewportHeight * 0.6}px)`;
      } else if (deltaY < -50) {
        // Dragged up moderately - go to partial height
        setSheetHeight('partial');
        sheetRef.current.style.transform = 'translateY(0)';
      } else {
        // Small movement - return to current state
        if (sheetHeight === 'fullscreen') {
          sheetRef.current.style.transform = `translateY(-${viewportHeight * 0.6}px)`;
        } else {
          sheetRef.current.style.transform = 'translateY(0)';
        }
      }
      
      // Remove transition after animation completes
      setTimeout(() => {
        if (sheetRef.current) {
          sheetRef.current.style.transition = '';
        }
      }, 300);
    }
    
    isDraggingRef.current = false;
    setIsDragging(false);
  };

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientY);
  };

  const handleTouchEnd = () => {
    handleEnd();
  };

  // Mouse events for desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientY);
  };

  // Click to close (for desktop users who just want to click the handle)
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Only close if it's a simple click (not a drag)
    if (!isDraggingRef.current) {
      onClose();
    }
  };

  // Add global mouse event listeners when dragging
  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      handleMove(e.clientY);
    };

    const handleMouseUp = () => {
      handleEnd();
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);
  // Double tap to toggle fullscreen
  const handleDoubleClick = () => {
    if (sheetHeight === 'fullscreen') {
      setSheetHeight('partial');
      if (sheetRef.current) {
        sheetRef.current.style.transition = 'transform 0.3s ease-out';
        sheetRef.current.style.transform = 'translateY(0)';
        setTimeout(() => {
          if (sheetRef.current) {
            sheetRef.current.style.transition = '';
          }
        }, 300);
      }
    } else {
      setSheetHeight('fullscreen');
      if (sheetRef.current) {
        sheetRef.current.style.transition = 'transform 0.3s ease-out';
        sheetRef.current.style.transform = `translateY(-${window.innerHeight * 0.6}px)`;
        setTimeout(() => {
          if (sheetRef.current) {
            sheetRef.current.style.transition = '';
          }
        }, 300);
      }
    }
  };

  return (
    <div 
      ref={sheetRef}
      className={`fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl transform transition-transform duration-300 z-30 ${
        isOpen ? 'translate-y-0' : 'translate-y-full'
      } ${isDragging ? 'transition-none' : ''} ${
        sheetHeight === 'fullscreen' ? 'h-[60vh]' : 'max-h-96'
      }`}
    >
      {/* Bottom Sheet Handle - Draggable */}
      <div 
        className={`flex justify-center py-3 cursor-grab active:cursor-grabbing select-none transition-colors ${
          isDragging ? 'bg-gray-100' : 'hover:bg-gray-50'
        }`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        <div className={`w-12 h-1 rounded-full transition-colors ${
          isDragging ? 'bg-gray-600' : 'bg-gray-400'
        }`}></div>
      </div>

      {/* Bottom Sheet Content */}
      <div className={`overflow-y-auto ${sheetHeight === 'fullscreen' ? 'h-[calc(60vh-60px)]' : 'max-h-96'}`}>
        {/* Events Section */}
        <div className="p-4 border-b border-pink-100">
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
                  onChange={(e) => onSetDateRange(e.target.value, endDate)}
                  className="w-full px-3 py-2 rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">結束日期</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => onSetDateRange(startDate, e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
            
            {/* Day Tabs for Mobile */}
            <div className="flex space-x-1 overflow-x-auto">
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => (
                <button
                  key={day}
                  onClick={() => onSetCurrentDay(day)}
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
          
          <div className="space-y-3">
            {onGetEventsForCurrentDay().length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <Calendar className="w-8 h-8 text-pink-300 mx-auto mb-2" />
                <p className="text-sm">第 {currentDay} 天暫無安排</p>
                <p className="text-xs text-gray-400 mt-1">點擊 + 按鈕添加活動</p>
              </div>
            ) : (
              onGetEventsForCurrentDay().map((event) => (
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
                            <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs">
                              {onGetWeatherIcon(event.isIndoor)}
                            </div>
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

        {/* Weather Section */}
        <div className="p-4">
          <WeatherCard
            weatherData={weatherData}
            isLoading={isWeatherLoading}
            error={weatherError}
            onRefresh={onFetchWeatherData}
            location="香港"
            date={onGetCurrentDate()}
          />
        </div>
      </div>

    </div>
  );
};

export default MobileEventsSection;
