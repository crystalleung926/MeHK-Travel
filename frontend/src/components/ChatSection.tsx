import React from 'react';
import { MessageCircle, Minimize2, Plus, X } from 'lucide-react';
import EventResponseParser from './EventResponseParser';
import type { EventData } from './EventCard';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface ChatSectionProps {
  // State
  isOpen: boolean;
  isMinimized: boolean;
  isMobile: boolean;
  chatMessages: ChatMessage[];
  chatInput: string;
  isChatLoading: boolean;
  chatStatus?: string;
  
  // Actions
  onToggleChat: () => void;
  onSetChatInput: (input: string) => void;
  onSendChatMessage: () => void;
  onClearChatHistory: () => void;
  onAddToSchedule?: (event: EventData) => void;
  onAddToList?: (event: EventData) => void;
  onAddManyToSchedule?: (events: EventData[]) => void;
  onEventSelection?: (events: EventData[], selectionPrompt: string) => void;
  className?: string;
}

const ChatSection: React.FC<ChatSectionProps> = ({
  isOpen,
  isMinimized,
  isMobile,
  chatMessages,
  chatInput,
  isChatLoading,
  chatStatus,
  onToggleChat,
  onSetChatInput,
  onSendChatMessage,
  onClearChatHistory,
  onAddToSchedule,
  onAddToList,
  onAddManyToSchedule,
  onEventSelection,
  className = ""
}) => {
  if (!isOpen) return null;

  return (
    <div className={`bg-white rounded-xl shadow-xl border border-gray-200 flex flex-col min-h-96 h-full ${className}`}>
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageCircle className="w-5 h-5 text-pink-500" />
            <h2 className="text-lg font-semibold text-gray-800">AI 助手</h2>
          </div>
          <div className="flex space-x-2">
            {isMobile ? (
              <button
                onClick={onToggleChat}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
                title="關閉聊天"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onToggleChat}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title={isMinimized ? "展開聊天" : "最小化聊天"}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClearChatHistory}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
              title="新對話"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-4 overflow-y-auto min-h-0">
        {chatMessages.length === 0 ? (
          <div className="text-center text-gray-500 mt-4">
            <MessageCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm">有什麼可以幫您的嗎？</p>
          </div>
        ) : (
          <div className="space-y-2">
            {chatMessages.map((message) => (
              <div key={message.id} className="space-y-2">
                <div
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                      message.role === 'user'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
                
                {/* Event Parser for Assistant Messages */}
                {message.role === 'assistant' && (
                  <div className="flex justify-start">
          <EventResponseParser
            content={message.content}
            onAddToSchedule={onAddToSchedule}
            onAddToList={onAddToList}
            onAddManyToSchedule={onAddManyToSchedule}
            onEventSelection={onEventSelection}
          />
                  </div>
                )}
              </div>
            ))}
            {isChatLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 px-3 py-2 rounded-lg border border-gray-200">
                  {chatStatus ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                      <span className="text-sm text-gray-600">{chatStatus}</span>
                    </div>
                  ) : (
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chat Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => onSetChatInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && onSendChatMessage()}
            placeholder="詢問行程相關問題..."
            className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={onSendChatMessage}
            disabled={!chatInput.trim() || isChatLoading}
            className="px-3 py-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm rounded-lg hover:from-pink-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
          >
            發送
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatSection;
