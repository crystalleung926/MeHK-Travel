import React, { useEffect, useRef } from 'react';
import { MessageCircle, Minimize2, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '../../stores/chatStore';
import { useUIStore } from '../../stores/uiStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import { usePlannerMapStore } from '../../stores/plannerMapStore';
import EventResponseParser from '../event/EventResponseParser';
import HumanInterventionCard from './HumanInterventionCard';
import StartingLocationSelector from './StartingLocationSelector';
import RouteRecommendationCard from './RouteRecommendationCard';
import GroupedRouteDisplay from './GroupedRouteDisplay';
import type { EventData } from '../event/EventCard';
import type { RouteRecommendation } from '../../types/routeRecommendation';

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
  
  // Auto-scroll refs
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);
  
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

  // Get map actions from planner map store
  const { calculateRoute } = usePlannerMapStore();
  
  // Get chat actions from chat store
  const { handleRouteButtonClick } = useChatStore();

  // Map control handler
  const handleMapControl = async (action: string, data: any) => {
    if (action === 'calculate_route' && data.waypoints) {
      try {
        await calculateRoute(data.waypoints);
      } catch (error) {
        // Handle error silently
      }
    } else if (action === 'add_marker' && data.marker_data) {
      // The map store will handle marker addition through the existing marker system
      // This is just for logging - actual marker handling is done through the map components
    }
  };

  // Get schedule actions from scheduleStore
  const {
    handleAddEventFromList,
    handleAddManyEventsFromList: onAddManyToSchedule,
    updatePlannedEvent,
    removePlannedEvent
  } = useScheduleStore();

  // Wrap event handlers
  const onAddToSchedule = (event: EventData) => {
    handleAddEventFromList(event);
  };

  const onAddToList = (event: EventData) => {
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
        // Handle error silently
      }
    }
  };


  // Check location permission when component mounts
  useEffect(() => {
    checkLocationPermissionStatus();
  }, [checkLocationPermissionStatus]);

  // Auto-scroll when messages stream/update
  useEffect(() => {
    // Align view so the last message starts at the top of the viewport
    if (lastMessageRef.current) {
      lastMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // Fallback to bottom anchor if last message ref not set yet
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [chatMessages, streamingResponse, isChatLoading]);

  // Handle human intervention
  useEffect(() => {
    if (humanIntervention) {
      // Handle human intervention if needed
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
          {isMobile ? (
            // Mobile: Show close button on the right
            <button
              onClick={onToggleChat}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
              aria-label={t('chat.closeChat')}
              title={t('chat.closeChat')}
            >
              <X size={16} />
            </button>
          ) : (
            // Desktop: Show minimize and new chat buttons
            <>
              {onToggleChatMinimize && (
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
            </>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 chat-messages"
        data-testid="chat-messages"
      >
        {chatMessages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <MessageCircle size={48} className="mx-auto mb-4 text-gray-300" />
            <p>{t('chat.welcomeMessage')}</p>
          </div>
        ) : (
          chatMessages.map((message, idx) => (
            <div
              key={message.id}
              ref={idx === chatMessages.length - 1 ? lastMessageRef : undefined}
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
                     result.tool_name === 'search_places_around_location_tool' ||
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
                        const toolResults = message.metadata.state_data?.tool_results || [];
                        const uiWantsEventCards = toolResults.some((r: any) => r.result?.result?.ui_action === 'show_event_cards');
                        const toolHasEvents = toolResults.some((r: any) => Array.isArray(r.result?.result?.events) && r.result.result.events.length > 0);
                        const hasEventData = message.metadata.hasStructuredEvent || 
                          (message.metadata.state_data?.events?.length ?? 0) > 0 ||
                          uiWantsEventCards || toolHasEvents ||
                          toolResults.some((result: any) => 
                            result.tool_name === 'create_event_tool' || 
                            result.tool_name === 'search_places_around_location_tool' ||
                            result.tool_name === 'search_places_around_location_tool' ||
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
                    
                    {/* Render starting location selector if AI asks about starting location */}
                    {(() => {
                      const isAIMessage = message.role === 'assistant';
                      const asksAboutStartingLocation = message.content?.toLowerCase()?.includes('starting location') ||
                                                     message.content?.toLowerCase()?.includes('start from') ||
                                                     message.content?.toLowerCase()?.includes('starting point') ||
                                                     message.content?.includes('Where would you like to start from');

                      // Detect structured tool signal
                      const toolResults = message.metadata?.state_data?.tool_results || [];
                      const askTool = toolResults.find((r: any) => r.tool_name === 'ask_starting_location_tool' || r.result?.result?.ui_action === 'show_starting_location_form');
                      const toolWantsStart = !!askTool || toolResults.some((r: any) => r.result?.result?.ui_action === 'show_starting_location_form');

                      return isAIMessage && (asksAboutStartingLocation || toolWantsStart);
                    })() && (
                      <StartingLocationSelector
                        destination={(() => {
                          const toolResults = message.metadata?.state_data?.tool_results || [];
                          const askTool = toolResults.find((r: any) => r.tool_name === 'ask_starting_location_tool' || r.result?.result?.ui_action === 'show_starting_location_form');
                          const toolDest = askTool?.result?.result?.destination;
                          if (toolDest) return toolDest;
                          const destinationMatch = message.content?.match(/route to ([^.]+)/i) || 
                                                 message.content?.match(/plan a route to ([^.]+)/i) ||
                                                 message.content?.match(/directions to ([^.]+)/i);
                          return destinationMatch ? destinationMatch[1].trim() : 'your destination';
                        })()}
                        onLocationSelected={() => {
                          // Handle location selected
                        }}
                        onCustomLocationSubmitted={() => {
                          // Handle custom location submitted
                        }}
                      />
                    )}
                    
                    {/* Render route button if message has route data */}
                    {(() => {
                      const hasMetadata = !!message.metadata;
                      const hasShowRouteButton = message.metadata?.showRouteButton;
                      const hasRouteData = message.metadata?.routeData;
                      
                      return hasMetadata && hasShowRouteButton && hasRouteData;
                    })() && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="text-sm font-medium text-blue-900 mb-1">Route Available</h4>
                            <p className="text-xs text-blue-700">
                              Click to show the route on the map with your location and destination markers.
                            </p>
                          </div>
                          <button
                            onClick={() => handleRouteButtonClick(message.metadata?.routeData)}
                            className="ml-3 px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-2"
                          >
                            <span>🗺️</span>
                            <span>Show Route</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Render routes if message has routes */}
                    {(() => {
                      // Check if there are routes to display
                      const routes = message.metadata?.state_data?.routes || [];
                      const toolResults = message.metadata?.state_data?.tool_results || [];
                      const uiShowCards = toolResults.some((r: any) => r.result?.result?.ui_action === 'show_route_cards');
                      const displayRoutes = routes
                        .map((r: any) => ({ ...r, type: r.type === 'drive' ? 'driving' : r.type === 'walk' ? 'walking' : r.type }))
                        .filter((route: any) => route.type && ['transit', 'driving', 'walking', 'general'].includes(route.type));
                      if (uiShowCards && displayRoutes.length === 0) {
                        // If backend signaled to show cards but types didn't match, show all as fallback
                        return true;
                      }
                      
                      return displayRoutes && Array.isArray(displayRoutes) && displayRoutes.length > 0;
                    })() && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-800 mb-3">
                          🚌 {t('chat.routes.title')}
                        </h4>
                        {(() => {
                          // Get routes from the unified routes data
                          const routes = message.metadata?.state_data?.routes || [];
                          const displayRoutes = routes
                            .map((r: any) => ({ ...r, type: r.type === 'drive' ? 'driving' : r.type === 'walk' ? 'walking' : r.type }))
                            .filter((route: any) => route.type && ['transit', 'driving', 'walking', 'general'].includes(route.type));
                          
                          return (
                            <GroupedRouteDisplay
                              routes={displayRoutes.length ? displayRoutes : routes}
                              onShowOnMap={(rec: RouteRecommendation) => {
                                // Handle show on map - dispatch event to map
                                if (rec.mapData) {
                                  const event = new CustomEvent('showRouteOnMap', {
                                    detail: {
                                      startCoordinates: rec.mapData.startCoordinates,
                                      endCoordinates: rec.mapData.endCoordinates,
                                      waypoints: rec.mapData.waypoints,
                                      routeType: rec.type || 'general',
                                      recommendation: rec
                                    }
                                  });
                                  window.dispatchEvent(event);
                                }
                              }}
                              onAddToEvent={(rec: RouteRecommendation) => {
                                // Handle add to event - this will be handled by the store
                                console.log('ChatSection: Route added to event:', rec);
                              }}
                            />
                          );
                        })()}
                      </div>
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
              
        {/* anchor for auto-scroll */}
        <div ref={messagesEndRef} />
        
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