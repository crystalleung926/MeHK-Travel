import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Edit, Trash2, MapPin, GripVertical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useScheduleStore } from '../../stores/scheduleStore';
import { useWeatherStore } from '../../stores/weatherStore';
import { useUIStore } from '../../stores/uiStore';
import WeatherCard from '../weather/WeatherCard';
import EventModal from './EventModal';
import { type EventFormData } from '../../stores/eventModalStore';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Import types from stores
import type { PlannedEvent } from '../../stores/scheduleStore';

interface EventsSectionProps {
  // Only UI actions that need to be controlled from outside
  onOpenEventModal: () => void;
}

// Sortable Event Item Component
const SortableEventItem: React.FC<{
  event: PlannedEvent;
  onEditEvent: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onGetWeatherIcon: (isIndoor: boolean) => React.ReactNode;
  onGetWeatherRiskColor: (weatherRisk: 'low' | 'medium' | 'high') => string;
  t: (key: string, options?: any) => string;
}> = ({ event, onEditEvent, onDeleteEvent, onGetWeatherIcon, onGetWeatherRiskColor, t }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: event.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg p-3 hover:from-pink-100 hover:to-purple-100 transition-all duration-200 border border-pink-100"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center space-x-2">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-200 rounded"
          >
            <GripVertical className="w-3 h-3 text-gray-400" />
          </div>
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
                {t('map.title')}
              </span>
            )}
          </div>
          <div className={`text-xs mt-1 ${onGetWeatherRiskColor(event.weatherRisk)}`}>
            {t('eventCard.weatherRiskLow').replace(':低', '')}: {event.weatherRisk === 'low' ? '低' : event.weatherRisk === 'medium' ? '中' : '高'}
          </div>
        </div>
      </div>
    </div>
  );
};

const EventsSection: React.FC<EventsSectionProps> = ({
  onOpenEventModal
}) => {
  const { t } = useTranslation();
  
  // Get schedule state from scheduleStore
  const {
    startDate,
    endDate,
    currentDay,
    totalDays,
    getCurrentDate,
    getEventsForCurrentDay,
    setDateRange: onSetDateRange,
    setCurrentDay: onSetCurrentDay,
    removePlannedEvent,
    updatePlannedEvent,
    handleReorderEvents: onReorderEvents
  } = useScheduleStore();

  // Get weather state from weatherStore
  const {
    weatherData,
    isWeatherLoading,
    weatherError,
    fetchWeatherData: onFetchWeatherData,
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
    onFetchWeatherData(currentDate);
  }, [currentDay, getCurrentDate, onFetchWeatherData, getCachedWeatherData]);

  // Get UI state from uiStore
  const { } = useUIStore();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);


  const onDeleteEvent = (eventId: string) => {
    removePlannedEvent(eventId);
  };

  // Weather utility functions
  const onGetWeatherIcon = (isIndoor: boolean): React.ReactNode => {
    if (isIndoor) return '🏠';
    return '☀️';
  };

  const onGetWeatherRiskColor = (weatherRisk: 'low' | 'medium' | 'high'): string => {
    switch (weatherRisk) {
      case 'low': return 'green';
      case 'medium': return 'yellow';
      case 'high': return 'red';
      default: return 'green';
    }
  };
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const currentEvents = getEventsForCurrentDay();
      const oldIndex = currentEvents.findIndex((event: PlannedEvent) => event.id === active.id);
      const newIndex = currentEvents.findIndex((event: PlannedEvent) => event.id === over?.id);

      const reorderedEvents = arrayMove(currentEvents, oldIndex, newIndex);
      
      // Update sequence numbers based on new order
      const updatedEvents = reorderedEvents.map((event, index) => ({
        ...event,
        sequenceNumber: index + 1
      }));

      if (onReorderEvents) {
        onReorderEvents(updatedEvents);
      }
    }
  };

  const handleEditEvent = (eventId: string) => {
    const event = getEventsForCurrentDay().find((e: PlannedEvent) => e.id === eventId);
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
      
      setEditingEvent({ event, initialData });
      setIsEditModalOpen(true);
    }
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
      setIsEditModalOpen(false);
      setEditingEvent(null);
    }
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditingEvent(null);
  };
  return (
    <div className="bg-white/90 backdrop-blur-md rounded-xl shadow-xl border border-pink-100 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-pink-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-800">{t('itinerary.title')}</h2>
          <button
            onClick={onOpenEventModal}
            className="p-2 bg-gradient-to-r from-pink-100 to-purple-100 hover:from-pink-200 hover:to-purple-200 rounded-lg text-pink-600 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        
        {/* Date Range Inputs */}
        <div className="mb-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('itinerary.startDate')}</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => onSetDateRange(e.target.value, endDate)}
                className="w-full px-3 py-2 rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('itinerary.endDate')}</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => onSetDateRange(startDate, e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
              />
            </div>
          </div>
          
          {/* Day Tabs */}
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
{t('itinerary.day', { day })}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col p-4">
        {/* Weather Section */}
        <div className="mb-4 flex-shrink-0">
          <WeatherCard
            weatherData={weatherData}
            isLoading={isWeatherLoading}
            error={weatherError}
            onRefresh={() => onFetchWeatherData(getCurrentDate(), 'Hong Kong', true)}
            location="香港"
            date={getCurrentDate()}
          />
        </div>

        {/* Events List - Scrollable and Draggable */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {getEventsForCurrentDay().length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <Calendar className="w-8 h-8 text-pink-300 mx-auto mb-2" />
              <p className="text-sm">{t('itinerary.noArrangements', { day: currentDay })}</p>
              <p className="text-xs text-gray-400 mt-1">{t('itinerary.addActivity')}</p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={getEventsForCurrentDay().map((event: PlannedEvent) => event.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3 pr-2">
                  {getEventsForCurrentDay().map((event: PlannedEvent) => (
                    <SortableEventItem
                      key={event.id}
                      event={event}
                      onEditEvent={handleEditEvent}
                      onDeleteEvent={onDeleteEvent}
                      onGetWeatherIcon={onGetWeatherIcon}
                      onGetWeatherRiskColor={onGetWeatherRiskColor}
                      t={t}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>

      {/* Edit Event Modal */}
      {isEditModalOpen && editingEvent && (
        <EventModal
          isOpen={isEditModalOpen}
          onClose={handleCloseEditModal}
          onSave={handleSaveEdit}
          selectedDate={editingEvent.event.date}
          existingEvents={getEventsForCurrentDay().filter((e: PlannedEvent) => e.id !== editingEvent.event.id)}
          initialEventData={editingEvent.initialData}
        />
      )}
    </div>
  );
};

export default EventsSection;
