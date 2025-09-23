import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, MessageCircle, Clock, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import EventResponseParser from './EventResponseParser';
import type { EventData } from './EventCard';

interface StreamingChatProps {
  userId?: string;
  sessionId?: string;
  language?: string;
  onAddToSchedule?: (event: EventData) => void;
  onAddToList?: (event: EventData) => void;
}

const StreamingChat: React.FC<StreamingChatProps> = ({
  userId = 'user123',
  sessionId = 'session456',
  language = 'auto',
  onAddToSchedule,
  onAddToList
}) => {
  const [messages, setMessages] = useState<Array<{ role: string; content: string; timestamp: string; metadata?: any }>>([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStatus, setCurrentStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [streamingResponse, setStreamingResponse] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingResponse]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      const chunks: Blob[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        await processVoiceStream(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Stop recording after 10 seconds or when user clicks stop
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
          setIsRecording(false);
        }
      }, 10000);
      
    } catch (error) {
      console.error('Error starting recording:', error);
      setError('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
  };

  const processVoiceStream = async (audioBlob: Blob) => {
    try {
      setIsProcessing(true);
      setError(null);
      setCurrentStatus('Processing voice...');
      
      const formData = new FormData();
      formData.append('voice', audioBlob, 'recording.webm');
      formData.append('user_id', userId);
      formData.append('session_id', conversationId ? conversationId.split('_')[1] : sessionId);
      formData.append('language', language);

      // Close any existing event source
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      // Create new event source for streaming
      const response = await fetch('/api/v1/stream-voice-llm', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              handleStreamingMessage(data);
            } catch (e) {
              console.error('Error parsing streaming data:', e);
            }
          }
        }
      }
      
    } catch (error) {
      console.error('Voice processing error:', error);
      setError(`Voice processing failed: ${error}`);
    } finally {
      setIsProcessing(false);
      setCurrentStatus('');
    }
  };

  const processTextStream = async (text: string) => {
    try {
      setIsProcessing(true);
      setError(null);
      setCurrentStatus('Processing text...');
      
      // Close any existing event source
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const response = await fetch('/api/v1/stream-text-llm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          user_id: userId,
          session_id: conversationId ? conversationId.split('_')[1] : sessionId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              handleStreamingMessage(data);
            } catch (e) {
              console.error('Error parsing streaming data:', e);
            }
          }
        }
      }
      
    } catch (error) {
      console.error('Text processing error:', error);
      setError(`Text processing failed: ${error}`);
    } finally {
      setIsProcessing(false);
      setCurrentStatus('');
    }
  };

  const handleStreamingMessage = (message: any) => {
    switch (message.type) {
      case 'status_update':
        setCurrentStatus(message.data.status || 'Processing...');
        break;
        
      case 'response_chunk':
        if (message.data.chunk) {
          setStreamingResponse(prev => prev + message.data.chunk!);
        }
        break;
        
      case 'text':
        // Handle streaming text tokens
        if (message.content) {
          setStreamingResponse(prev => prev + message.content);
        }
        // Capture conversation ID from metadata
        if (message.metadata?.conversation_id && !conversationId) {
          setConversationId(message.metadata.conversation_id);
        }
        break;
        
      case 'tool':
        // Handle tool status messages as separate status updates
        setCurrentStatus(message.content || 'Using tools...');
        // Don't accumulate tool messages in streaming response
        break;
        
      case 'complete_response':
        // Handle complete final response
        if (message.content) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: message.content,
            timestamp: new Date().toISOString(),
            metadata: { is_complete: true }
          }]);
        }
        setStreamingResponse('');
        break;
        
      case 'complete':
        // Handle completion with final response
        if (message.response) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: message.response,
            timestamp: new Date().toISOString(),
            metadata: { is_complete: true }
          }]);
        }
        setStreamingResponse('');
        // Capture conversation ID from metadata
        if (message.metadata?.conversation_id && !conversationId) {
          setConversationId(message.metadata.conversation_id);
        }
        break;
        
      case 'tool_status':
        setCurrentStatus(message.data.status || 'Using tools...');
        break;
        
      case 'error':
        setError(message.message || message.data?.error || 'Unknown error occurred');
        setStreamingResponse('');
        break;
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;
    
    const userMessage = {
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    
    await processTextStream(inputText);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearMessages = () => {
    setMessages([]);
    setStreamingResponse('');
    setError(null);
    setConversationId(null);
  };

  const getStatusIcon = () => {
    if (isProcessing) {
      return <Clock className="w-4 h-4 text-yellow-500 animate-spin" />;
    } else if (error) {
      return <XCircle className="w-4 h-4 text-red-500" />;
    } else {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    }
  };

  return (
    <div className="flex flex-col min-h-96 h-full max-w-4xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <MessageCircle className="w-6 h-6 text-blue-500" />
          <h2 className="text-xl font-semibold">Streaming Chat</h2>
          {getStatusIcon()}
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500">Language: {language}</span>
          <button
            onClick={clearMessages}
            className="p-2 text-gray-500 hover:text-red-500 transition-colors"
            title="Clear messages"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status Bar */}
      {currentStatus && (
        <div className="px-4 py-3 bg-pink-50 border-b border-pink-200">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-pink-500 animate-spin" />
            <span className="text-sm text-pink-700 font-medium">{currentStatus}</span>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="px-4 py-2 bg-red-50 border-b border-red-200">
          <div className="flex items-center space-x-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {messages.map((message, index) => (
          <div key={index} className="space-y-2">
            <div
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <div className="text-sm prose prose-sm max-w-none">
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                      li: ({ children }) => <li className="mb-1">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                      em: ({ children }) => <em className="italic">{children}</em>,
                      code: ({ children }) => <code className="bg-gray-200 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                      pre: ({ children }) => <pre className="bg-gray-200 p-2 rounded text-xs font-mono overflow-x-auto">{children}</pre>,
                      blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic">{children}</blockquote>,
                      h1: ({ children }) => <h1 className="text-lg font-bold mb-2">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-base font-bold mb-2">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
                <p className="text-xs opacity-70 mt-1">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
            
            {/* Event Parser for Assistant Messages */}
            {message.role === 'assistant' && (
              <div className="flex justify-start">
                <EventResponseParser
                  content={message.content}
                  onAddToSchedule={onAddToSchedule}
                  onAddToList={onAddToList}
                />
              </div>
            )}
          </div>
        ))}
        
        {/* Streaming Response */}
        {streamingResponse && (
          <div className="space-y-2">
            <div className="flex justify-start">
              <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-100 text-gray-800">
                <div className="text-sm prose prose-sm max-w-none">
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                      li: ({ children }) => <li className="mb-1">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                      em: ({ children }) => <em className="italic">{children}</em>,
                      code: ({ children }) => <code className="bg-gray-200 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                      pre: ({ children }) => <pre className="bg-gray-200 p-2 rounded text-xs font-mono overflow-x-auto">{children}</pre>,
                      blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic">{children}</blockquote>,
                      h1: ({ children }) => <h1 className="text-lg font-bold mb-2">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-base font-bold mb-2">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
                    }}
                  >
                    {streamingResponse}
                  </ReactMarkdown>
                </div>
                <p className="text-xs opacity-70 mt-1">Streaming...</p>
              </div>
            </div>
            
            {/* Event Parser for Streaming Response */}
            <div className="flex justify-start">
              <EventResponseParser
                content={streamingResponse}
                onAddToSchedule={onAddToSchedule}
                onAddToList={onAddToList}
              />
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          {/* Voice Recording Button */}
          <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isProcessing}
            className={`p-3 rounded-full transition-colors ${
              isRecording
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
            } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isRecording ? 'Stop recording' : 'Start recording'}
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Text Input */}
          <div className="flex-1 flex space-x-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message or record voice..."
              disabled={isProcessing}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputText.trim() || isProcessing}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreamingChat;
