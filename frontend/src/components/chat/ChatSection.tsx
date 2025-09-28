import React, { useEffect } from 'react';
import { MessageCircle, Minimize2, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '../../stores/chatStore';
import { useUIStore } from '../../stores/uiStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import { useMapStore } from '../../stores/mapStore';
import EventResponseParser from '../event/EventResponseParser';
import HumanInterventionCard from './HumanInterventionCard';
import type { EventData } from '../event/EventCard';

interface ChatSectionProps {
  // Only UI state that needs to be controlled from outside
  isOpen: boolean;
  isMobile: boolean;
  className?: string;
}

const ChatSection: React.FC<ChatSectionProps> = ({
  isOpen,
  isMobile,
  className = ""
}) => {
  const { t } = useTranslation();
  
  // Get chat state from chatStore
  const {
    messages: chatMessages,
    chatInput,
    isProcessing: isChatLoading,
    currentStatus: chatStatus,
    streamingResponse,
    error: chatError,
    humanIntervention,
    locationPermissionGranted,
    handleLocationPermissionResponse,
    checkLocationPermissionStatus,
    setChatInput,
    sendMessage,
    clearMessages: onClearChatHistory
  } = useChatStore();

  // Get UI actions from uiStore
  const {
    toggleChat: onToggleChat,
    toggleChatMinimize: onToggleChatMinimize
  } = useUIStore();

  // Get map actions from mapStore
  const { calculateRoute } = useMapStore();

  // Map control handler
  const handleMapControl = async (action: string, data: any) => {
    console.log('🗺️ ChatSection: Map control action:', action, data);
    
    if (action === 'calculate_route' && data.waypoints) {
      try {
        console.log('🗺️ ChatSection: Calculating route with waypoints:', data.waypoints);
        await calculateRoute(data.waypoints);
        console.log('🗺️ ChatSection: Route calculation completed');
      } catch (error) {
        console.error('🗺️ ChatSection: Route calculation failed:', error);
      }
    } else if (action === 'add_marker' && data.marker_data) {
      try {
        console.log('🗺️ ChatSection: Adding marker:', data.marker_data);
        // The map store will handle marker addition through the existing marker system
        // This is just for logging - actual marker handling is done through the map components
        console.log('🗺️ ChatSection: Marker data received for frontend processing');
      } catch (error) {
        console.error('🗺️ ChatSection: Marker addition failed:', error);
      }
    }
  };

  // Get schedule actions from scheduleStore
  const {
    handleAddEventFromList,
    handleAddManyEventsFromList: onAddManyToSchedule,
    updatePlannedEvent,
    removePlannedEvent
  } = useScheduleStore();

  // Wrap event handlers with debugging
  const onAddToSchedule = (event: EventData) => {
    console.log('🎯 ChatSection: Adding event to schedule:', event);
    handleAddEventFromList(event);
  };

  const onAddToList = (event: EventData) => {
    console.log('📝 ChatSection: Adding event to list:', event);
    handleAddEventFromList(event);
  };

  // Wrap event handlers to match expected signatures
  const onEditEvent = (event: EventData) => {
    // Convert EventData to PlannedEvent format for editing
    const plannedEvent = {
      id: event.event_id || `event_${Date.now()}`,
      name: event.event_name,
      description: event.description || '',
      location: event.location,
      date: event.date_start || new Date().toISOString().split('T')[0],
      startTime: event.time_start || '10:00',
      endTime: event.time_end || '11:00',
      price: (event.price || 0).toString(),
      event_type: event.event_type,
      url: event.url || '',
      image: '',
      isFree: event.price === 0,
      isOutdoor: false,
      isIndoor: true,
      coordinates: event.coordinates,
      weatherRisk: 'low' as const,
      sequenceNumber: 1
    };
    updatePlannedEvent(plannedEvent.id, plannedEvent);
  };

  const onDeleteEvent = (event: EventData) => {
    const eventId = event.event_id || `event_${Date.now()}`;
    removePlannedEvent(eventId);
  };

  // Handle sending chat message
  const onSendChatMessage = async () => {
    if (chatInput.trim()) {
      try {
        await sendMessage(chatInput);
        setChatInput('');
      } catch (error) {
        console.error('❌ Error sending message:', error);
      }
    }
  };


  // Check location permission when component mounts
  useEffect(() => {
    checkLocationPermissionStatus();
  }, [checkLocationPermissionStatus]);

  // Debug human intervention
  useEffect(() => {
    if (humanIntervention) {
      console.log('🔍 ChatSection: humanIntervention detected:', humanIntervention);
      console.log('🔍 ChatSection: locationPermissionGranted:', locationPermissionGranted);
    }
  }, [humanIntervention, locationPermissionGranted]);
  
  if (!isOpen) return null;

  return (
    <div className={`bg-white rounded-xl shadow-xl border border-gray-200 flex flex-col min-h-96 h-full ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200  rounded-t-xl">
        <div className="flex items-center space-x-2">
          <MessageCircle size={20} className="text-pink-500" />
          <h3 className="font-semibold text-gray-800">{t('chat.title')}</h3>
        </div>
        <div className="flex items-center space-x-2">
          {!isMobile && onToggleChatMinimize && (
            <button
              onClick={onToggleChatMinimize}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
              aria-label={t('chat.minimizeChat')}
              title={t('chat.minimizeChat')}
            >
              <Minimize2 size={16} />
            </button>
          )}
          <button
            onClick={onClearChatHistory}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
            aria-label={t('chat.newChat')}
            title={t('chat.newChat')}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <MessageCircle size={48} className="mx-auto mb-4 text-gray-300" />
            <p>{t('chat.welcomeMessage')}</p>
          </div>
        ) : (
          chatMessages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-pink-500 text-white'
                    : 'bg-gray-100 text-gray-800'
                } ${message.role === 'assistant' && message.metadata?.is_complete && 
                  (message.metadata.hasStructuredEvent || 
                   message.metadata.state_data?.events?.length > 0 ||
                   message.metadata.state_data?.tool_results?.some((result: any) => 
                     result.tool_name === 'create_event_tool' || 
                     result.tool_name === 'search_places_tool' ||
                     result.tool_name === 'get_user_events_list_tool' ||
                     result.tool_name === 'trip_planning_tool' ||
                     result.tool_name === 'control_map_tool'
                   )) ? 'max-w-full lg:max-w-2xl' : ''}`}
              >
                {message.role === 'user' ? (
                  <p className="text-sm">{message.content}</p>
                ) : (
                  <div className="text-sm prose prose-sm max-w-none">
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                        em: ({ children }) => <em className="italic">{children}</em>,
                        ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                        li: ({ children }) => <li className="mb-1">{children}</li>,
                        h1: ({ children }) => <h1 className="text-lg font-bold mb-2">{children}</h1>,
                        h2: ({ children }) => <h2 className="text-base font-bold mb-2">{children}</h2>,
                        h3: ({ children }) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
                        br: () => <br />,
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                    
                    {/* Render event card inside the message if metadata contains structured data */}
                    {message.metadata && message.metadata.is_complete && (
                      (() => {
                        const hasEventData = message.metadata.hasStructuredEvent || 
                          message.metadata.state_data?.events?.length > 0 ||
                          message.metadata.state_data?.tool_results?.some((result: any) => 
                            result.tool_name === 'create_event_tool' || 
                            result.tool_name === 'search_places_tool' ||
                            result.tool_name === 'get_user_events_list_tool' ||
                            result.tool_name === 'trip_planning_tool' ||
                            result.tool_name === 'control_map_tool'
                          );
                        
                        return hasEventData && (
                          <div className="mt-3">
                            <EventResponseParser
                              content={message.content}
                              metadata={message.metadata}
                              onAddToSchedule={onAddToSchedule}
                              onAddToList={onAddToList}
                              onAddManyToSchedule={onAddManyToSchedule}
                              onEditEvent={onEditEvent}
                              onDeleteEvent={onDeleteEvent}
                              onMapControl={handleMapControl}
                            />
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}
                <p className="text-xs opacity-70 mt-1">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
        
        {/* show loading status*/}
       {isChatLoading && (
          <div
          className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg `}
        >
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                  <span className="text-sm">{chatStatus || t('chat.thinking')}</span>
                </div>
              </div>
              )}
              
        {/* show error status*/}
        {chatError && (
          <div className="flex justify-start">
            <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-red-100 text-red-800">
              <div className="flex items-center space-x-2">
                <span className="text-red-500">❌</span>
                <span className="text-sm">{chatError}</span>
              </div>
            </div>
          </div>
        )}

        {/* Human Intervention Display */}
        {humanIntervention && (
          <HumanInterventionCard
            intervention={humanIntervention}
            locationPermissionGranted={locationPermissionGranted}
            onLocationPermissionResponse={handleLocationPermissionResponse}
          />
        )}
          
          
        
      </div>


      {/* Input Area */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && onSendChatMessage()}
            placeholder={t('chat.placeholder')}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            disabled={isChatLoading}
          />
          <button
            onClick={onSendChatMessage}
            disabled={!chatInput.trim() || isChatLoading}
            className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-1"
          >
            <Plus size={16} />
            <span>{t('chat.send')}</span>
          </button>
        </div>
        
       
      </div>
    </div>
  );
};

export default ChatSection;