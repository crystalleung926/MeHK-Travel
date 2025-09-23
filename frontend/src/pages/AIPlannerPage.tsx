import React from 'react';
import { ChevronUp, ChevronDown, MessageCircle } from 'lucide-react';
import { useAIPlannerController } from '../hooks/useAIPlannerController';
import MapSection from '../components/MapSection';
import EventsSection from '../components/EventsSection';
import ChatSection from '../components/ChatSection';
import MobileEventsSection from '../components/MobileEventsSection';
import EventModal from '../components/EventModal';
import DraggableChatButton from '../components/DraggableChatButton';
import type { EventData } from '../components/EventCard';

const AIPlannerPage: React.FC = () => {
  const { state, actions } = useAIPlannerController();

  const mapEventToPlanned = (ev: EventData) => ({
    name: ev.event_name,
    description: ev.description || '',
    location: ev.location,
    startTime: ev.time_start || '10:00',
    endTime: ev.time_end || '11:00',
    price: ev.price,
    event_type: ev.event_type,
    url: ev.url,
    image: '',
    isFree: ev.price === 0,
    isOutdoor: false,
    isIndoor: true,
    coordinates: ev.coordinates ? { x: ev.coordinates.x, y: ev.coordinates.y } : undefined
  });

  const {
    startDate,
    endDate,
    currentDay,
    totalDays,
    isMobile,
    isChatOpen,
    isChatMinimized,
    isBottomSheetOpen,
    weatherData,
    chatMessages,
    chatInput,
    isChatLoading,
    isWeatherLoading,
    weatherError,
    isEventModalOpen,
    chatStatus
  } = state;

  return (
    <div className="h-full min-h-full bg-gradient-to-br from-pink-50 via-purple-50 to-pink-100 flex flex-col">
      {/* Main Content */}
      <div className="flex-1 relative min-h-0 h-full">
        {/* Desktop Layout - 3 Section Grid */}
        {!isMobile && (
          <div className={`absolute inset-0 grid gap-4 p-4 h-full ${isChatMinimized ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {/* Events Section */}
            <EventsSection
              startDate={startDate}
              endDate={endDate}
              currentDay={currentDay}
              totalDays={totalDays}
              weatherData={weatherData}
              isWeatherLoading={isWeatherLoading}
              weatherError={weatherError}
              onSetDateRange={actions.setDateRange}
              onSetCurrentDay={actions.setCurrentDay}
              onOpenEventModal={actions.openEventModal}
              onEditEvent={actions.editEvent}
              onDeleteEvent={actions.deleteEvent}
              onFetchWeatherData={actions.refreshWeatherData}
              onGetCurrentDate={actions.getCurrentDate}
              onGetEventsForCurrentDay={actions.getEventsForCurrentDay}
              onGetWeatherIcon={actions.getWeatherIcon}
              onGetWeatherRiskColor={actions.getWeatherRiskColor}
            />

            {/* Map Section */}
            <MapSection 
              isMinimized={isChatMinimized} 
              events={actions.getEventsForCurrentDay()}
              onAddEvent={actions.addEvent}
            />

            {/* Chat Section */}
            <ChatSection
              isOpen={!isChatMinimized}
              isMinimized={isChatMinimized}
              isMobile={isMobile}
              chatMessages={chatMessages}
              chatInput={chatInput}
              isChatLoading={isChatLoading}
              chatStatus={chatStatus}
              onToggleChat={actions.toggleChat}
              onSetChatInput={actions.setChatInput}
              onSendChatMessage={actions.sendChatMessage}
              onClearChatHistory={actions.clearChatHistory}
              onAddToSchedule={(ev) => actions.addEvent(mapEventToPlanned(ev))}
              onAddToList={(ev) => actions.addEvent(mapEventToPlanned(ev))}
              onAddManyToSchedule={(events) => events.forEach(ev => actions.addEvent(mapEventToPlanned(ev)))}
              onEventSelection={(events, selectionPrompt) => {
                // Handle event selection - could show a modal or update chat input
                console.log('Event selection required:', events, selectionPrompt);
                // For now, just log - could implement a selection modal later
              }}
            />

            {/* Floating Chat Button for Desktop when minimized */}
            {isChatMinimized && (
              <button
                onClick={actions.toggleChat}
                className="fixed bottom-4 right-4 p-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full shadow-lg hover:from-pink-600 hover:to-purple-700 transition-all duration-200 z-40"
              >
                <MessageCircle className="w-6 h-6" />
              </button>
            )}
          </div>
        )}

        {/* Mobile Layout */}
        {isMobile && (
          <>
            {/* Full Screen Map Background */}
            <div className="absolute inset-0">
              <MapSection 
                isMinimized={true} 
                className="h-full" 
                events={actions.getEventsForCurrentDay()}
                onAddEvent={actions.addEvent}
              />
            </div>

            {/* Floating Bottom Sheet Toggle Button */}
            <button
              onClick={actions.toggleBottomSheet}
              className="fixed bottom-20 left-1/2 transform -translate-x-1/2 p-3 bg-white rounded-full shadow-lg border border-pink-200 z-30"
            >
              {isBottomSheetOpen ? (
                <ChevronDown className="w-6 h-6 text-pink-500" />
              ) : (
                <ChevronUp className="w-6 h-6 text-pink-500" />
              )}
            </button>

            {/* Draggable Chat Button */}
            <DraggableChatButton onClick={actions.toggleChat} />

            {/* Mobile Bottom Sheet */}
            <MobileEventsSection
              isOpen={isBottomSheetOpen}
              startDate={startDate}
              endDate={endDate}
              currentDay={currentDay}
              totalDays={totalDays}
              weatherData={weatherData}
              isWeatherLoading={isWeatherLoading}
              weatherError={weatherError}
              onSetDateRange={actions.setDateRange}
              onSetCurrentDay={actions.setCurrentDay}
              onOpenEventModal={actions.openEventModal}
              onEditEvent={actions.editEvent}
              onDeleteEvent={actions.deleteEvent}
              onFetchWeatherData={actions.refreshWeatherData}
              onGetCurrentDate={actions.getCurrentDate}
              onGetEventsForCurrentDay={actions.getEventsForCurrentDay}
              onGetWeatherIcon={actions.getWeatherIcon}
              onGetWeatherRiskColor={actions.getWeatherRiskColor}
              onClose={actions.closeBottomSheet}
            />

            {/* Mobile Chat Modal */}
            {isChatOpen && (
              <div className="fixed inset-0 bg-white z-40 flex flex-col">
                <ChatSection
                  isOpen={isChatOpen}
                  isMinimized={false}
                  isMobile={isMobile}
                  chatMessages={chatMessages}
                  chatInput={chatInput}
                  isChatLoading={isChatLoading}
                  chatStatus={chatStatus}
                  onToggleChat={actions.toggleChat}
                  onSetChatInput={actions.setChatInput}
                  onSendChatMessage={actions.sendChatMessage}
                  onClearChatHistory={actions.clearChatHistory}
                  className="h-full"
                  onAddToSchedule={(ev) => actions.addEvent(mapEventToPlanned(ev))}
                  onAddToList={(ev) => actions.addEvent(mapEventToPlanned(ev))}
                  onAddManyToSchedule={(events) => events.forEach(ev => actions.addEvent(mapEventToPlanned(ev)))}
                  onEventSelection={(events, selectionPrompt) => {
                    // Handle event selection - could show a modal or update chat input
                    console.log('Event selection required:', events, selectionPrompt);
                    // For now, just log - could implement a selection modal later
                  }}
                />
              </div>
            )}
          </>
        )}

        {/* Event Modal - Outside main content with high z-index */}
        <EventModal
          isOpen={isEventModalOpen}
          onClose={actions.closeEventModal}
          onSave={actions.addEvent}
          selectedDate={actions.getCurrentDate()}
          existingEvents={actions.getEventsForCurrentDay().map(event => ({
            id: event.id,
            startTime: event.startTime,
            endTime: event.endTime,
            name: event.name
          }))}
        />
      </div>
    </div>
  );
};

export default AIPlannerPage;