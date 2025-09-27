import React, { useEffect } from 'react';
import { MessageCircle, Calendar } from 'lucide-react';
import { useUIStore } from '../stores/uiStore';
import { useWeatherStore } from '../stores/weatherStore';
import { useScheduleStore } from '../stores/scheduleStore';
import MapSection from '../components/map/MapSection';
import EventsSection from '../components/event/EventsSection';
import ChatSection from '../components/chat/ChatSection';
import MobileEventsSection from '../components/event/MobileEventsSection';
import EventModal from '../components/event/EventModal';
import DraggableChatButton from '../components/chat/DraggableChatButton';

const AIPlannerPage: React.FC = () => {
  // UI state
  const { 
    isMobile, 
    isChatOpen, 
    isChatMinimized, 
    isBottomSheetOpen, 
    isEventModalOpen,
    toggleChat,
    toggleBottomSheet,
    setEventModalOpen,
    initializeMobileDetection
  } = useUIStore();

  // Schedule state
  const { 
    getCurrentDate,
    getEventsForCurrentDay,
    handleAddEventFromForm
  } = useScheduleStore();

  // Weather state
  const { fetchWeatherData } = useWeatherStore();

  // Initialize mobile detection and fetch weather on mount
  useEffect(() => {
    const cleanup = initializeMobileDetection();
    fetchWeatherData(getCurrentDate());
    
    return cleanup;
  }, [initializeMobileDetection, fetchWeatherData, getCurrentDate]);

  return (
    <div className="h-full min-h-full bg-gradient-to-br from-pink-50 via-purple-50 to-pink-100 flex flex-col">
      {/* Main Content */}
      <div className="flex-1 relative min-h-0 h-full">
        {/* Desktop Layout - 3 Section Grid */}
        {!isMobile && (
          <div className={`h-full grid gap-4 p-4 ${isChatMinimized ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {/* Events Section */}
            <EventsSection
              onOpenEventModal={() => setEventModalOpen(true)}
            />

            {/* Map Section */}
            <MapSection 
              isMinimized={isChatMinimized}
              isMobile={false}
            />

            {/* Chat Section */}
            <ChatSection
              isOpen={!isChatMinimized}
              isMobile={isMobile}
            />
          </div>
        )}

        {/* Mobile Layout */}
        {isMobile && (
          <div className="h-full flex flex-col">
            {/* Mobile Map Section - Full screen with navigation bar space */}
            <div className={`fixed top-20 left-0 right-0 bottom-20 transition-all duration-300 ${isBottomSheetOpen ? 'top-1/3' : 'top-20'}`}>
              <MapSection 
                isMinimized={false}
                className="h-full"
                isMobile={true}
              />
            </div>

            {/* Mobile Events Section - Bottom Sheet */}
            <MobileEventsSection
              isBottomSheetOpen={isBottomSheetOpen}
              onToggleBottomSheet={toggleBottomSheet}
              onOpenEventModal={() => setEventModalOpen(true)}
            />

            {/* Mobile Chat Overlay */}
            {isChatOpen && (
              <div className="fixed inset-0 bg-white z-40 flex flex-col">
                <ChatSection
                  isOpen={isChatOpen}
                  isMobile={isMobile}
                  className="h-full"
                />
              </div>
            )}

            {/* Mobile Bottom Sheet Trigger Button - Sticky Tab Style */}
            {!isBottomSheetOpen && (
              <div className="fixed bottom-20 left-0 right-0 z-30 flex justify-center">
                <button
                  onClick={toggleBottomSheet}
                  className="bg-white hover:bg-gray-50 text-pink-500 px-8 py-3 rounded-t-2xl transition-all duration-300 flex items-center space-x-2 border border-pink-200"
                  aria-label="Open events"
                >
                  <Calendar size={20} className="text-pink-500" />
                  <span className="font-medium text-pink-500">查看行程 ({getEventsForCurrentDay().length} 個活動)</span>
                  <div className="w-2 h-2 bg-pink-500 rounded-full"></div>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Floating Chat Button for Desktop when minimized */}
        {isChatMinimized &&!isMobile && (
          <button
            onClick={toggleChat}
            className="fixed bottom-6 right-6 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white p-4 rounded-full transition-colors z-30"
            aria-label="Open chat"
          >
            <MessageCircle size={24} />
          </button>
        )}

        {/* Floating Chat Button for Mobile */}
        {isMobile && !isChatOpen && (
          <DraggableChatButton onClick={toggleChat} />
        )}
      </div>

      {/* Event Modal - Outside main content with high z-index */}
      <EventModal
        isOpen={isEventModalOpen}
        onClose={() => setEventModalOpen(false)}
        onSave={handleAddEventFromForm}
        selectedDate={getCurrentDate()}
        existingEvents={getEventsForCurrentDay()}
      />
    </div>
  );
};

export default AIPlannerPage;