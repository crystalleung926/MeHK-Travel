import React from 'react';
import { MessageCircle, Minimize2, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '../../stores/chatStore';
import { useUIStore } from '../../stores/uiStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import EventResponseParser from '../event/EventResponseParser';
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
    currentMessageMetadata,
    setChatInput,
    sendMessage,
    clearMessages: onClearChatHistory
  } = useChatStore();

  // Get UI actions from uiStore
  const {
    toggleChat: onToggleChat,
    toggleChatMinimize: onToggleChatMinimize
  } = useUIStore();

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

  // Handle event selection (placeholder for now)
  const onEventSelection = (events: EventData[], selectionPrompt: string) => {
    console.log('Event selection required:', events, selectionPrompt);
    // Could implement a selection modal later
  };

  // Handle map control (placeholder for now)
  const onMapControl = (action: string, data: any) => {
    console.log('Map control:', action, data);
  };

  // Handle center map (placeholder for now)
  const onCenterMap = (position: { lat: number; lng: number }) => {
    console.log('Center map:', position);
  };

  // Handle add place to events (placeholder for now)
  const onAddPlaceToEvents = (place: any) => {
    console.log('Add place to events:', place);
  };
  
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
            onClick={onToggleChat}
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
                }`}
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
                  </div>
                )}
                <p className="text-xs opacity-70 mt-1">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
        
        {/* Streaming Response */}
        {isChatLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-lg max-w-xs lg:max-w-md">
              {streamingResponse ? (
                <div className="text-sm prose prose-sm max-w-none">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                      em: ({ children }) => <em className="italic">{children}</em>,
                      ul: ({ children }) => <ul className="list-disc list-inside mb-3">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside mb-3">{children}</ol>,
                      li: ({ children }) => <li className="mb-1">{children}</li>,
                      h1: ({ children }) => <h1 className="text-lg font-bold mb-3">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-base font-bold mb-3">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-sm font-bold mb-2">{children}</h3>,
                      br: () => <br />,
                    }}
                  >
                    {streamingResponse}
                  </ReactMarkdown>
                  <div className="flex items-center space-x-2 mt-3 pt-2 border-t border-gray-200">
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-600"></div>
                    <span className="text-xs text-gray-500">{chatStatus || t('chat.thinking')}</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                  <span className="text-sm">{chatStatus || t('chat.thinking')}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Event Response Parser - Show for latest assistant message OR during streaming with event data */}
      {(() => {
        const latestMessage = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1] : null;
        const hasAssistantMessage = latestMessage && latestMessage.role === 'assistant';
        const hasEventDataInMessage = latestMessage && latestMessage.metadata && latestMessage.metadata.hasStructuredEvent;
        const hasEventDataInStreaming = isChatLoading && streamingResponse && currentMessageMetadata && currentMessageMetadata.hasStructuredEvent;
        
        console.log('🔍 ChatSection: EventResponseParser conditions:', {
          hasAssistantMessage,
          hasEventDataInMessage,
          hasEventDataInStreaming,
          currentMessageMetadata,
          streamingResponse: streamingResponse ? streamingResponse.substring(0, 100) : null
        });
        
        return (hasAssistantMessage || hasEventDataInStreaming) && (
          <EventResponseParser
            content={hasEventDataInStreaming ? streamingResponse : (latestMessage?.content || '')}
            metadata={(() => {
              if (hasEventDataInStreaming) {
                console.log('🔍 ChatSection: Using streaming metadata:', currentMessageMetadata);
                return currentMessageMetadata || {};
              } else {
                console.log('🔍 ChatSection: Using message metadata:', latestMessage?.metadata);
                return latestMessage?.metadata || {};
              }
            })()}
          onAddToSchedule={onAddToSchedule}
          onAddToList={onAddToList}
          onAddManyToSchedule={onAddManyToSchedule}
          onEventSelection={onEventSelection}
          onEditEvent={onEditEvent}
          onDeleteEvent={onDeleteEvent}
          onMapControl={onMapControl}
          onCenterMap={onCenterMap}
          onAddPlaceToEvents={onAddPlaceToEvents}
        />
        );
      })()}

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
        
        {/* Clear Chat Button */}
        {chatMessages.length > 0 && (
          <button
            onClick={onClearChatHistory}
            className="mt-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            {t('chat.clearHistory')}
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatSection;