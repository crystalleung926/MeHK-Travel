import { LocationController } from '../controllers/LocationController';

export interface ChatMessage {
  id: string;
  role: string;
  content: string;
  timestamp: string;
  metadata?: {
    is_complete?: boolean;
    places?: any[];
    events?: any[];
    schedule?: any[];
    plan?: any[];
    trip?: any[];
    itinerary?: any[];
    human_intervention?: any;
    tool_calls?: any[];
    [key: string]: any;
  };
}

export interface StreamingMessage {
  type: string;
  content?: string;
  message?: string;
  response?: string;
  data?: any;
  metadata?: any;
  intervention_type?: string;
  action?: string;
  destination?: any;
  context?: any;
}

export interface ChatState {
  messages: ChatMessage[];
  streamingResponse: string;
  conversationId: string | null;
  humanIntervention: any;
  isProcessing: boolean;
  currentStatus: string;
  error: string | null;
}

export class ChatService {
  private locationController: LocationController;
  private eventSourceRef: any = null;

  constructor() {
    this.locationController = new LocationController();
  }

  /**
   * Process text input and return a generator for streaming responses
   */
  async *processTextStream(
    text: string,
    userId: string,
    sessionId: string,
    conversationId: string | null
  ): AsyncGenerator<StreamingMessage, void, unknown> {
    try {
      const response = await fetch('/api/v1/chat/stream-text-llm', {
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
              yield data;
            } catch (e) {
              console.error('Error parsing streaming data:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Text processing error:', error);
      throw error;
    }
  }

 

  /**
   * Handle location permission response
   */
  async handleLocationPermissionResponse(
    granted: boolean,
    destination: any,
    conversationId: string,
    onStreamingMessage: (message: StreamingMessage) => void,
    onError: (error: string | null) => void,
    setIsProcessing: (isProcessing: boolean) => void
  ): Promise<void> {
    this.locationController.setConversationId(conversationId);
    
    await this.locationController.handleLocationPermissionResponse(
      granted,
      destination,
      onStreamingMessage,
      onError,
      setIsProcessing
    );
  }

  /**
   * Get tool status message for display
   */
  getToolStatusMessage(toolName: string): string {
    const toolMessages: Record<string, string> = {
      'search_places_around_location_tool': '🔍 Searching for places and attractions...',
      'control_map_tool': '🗺️ Using control_map_tool...',
      'search_hk_events_tool': '📅 Searching for events...',
      'get_weather_tool': '🌤️ Getting weather information...',
      'create_multi_day_trip_plan': '🧭 Creating your multi-day trip plan...',
      'create_itinerary_tool': '🗓️ Building an itinerary...',
      'create_event_tool': '📝 Creating event...',
      'web_search_tool': '🌐 Searching the web...',
      'generate_route_map_tool': '🗺️ Generating route...',
      'get_nearby_facilities_tool': '🏢 Finding nearby facilities...',
      'suggest_route_optimization_tool': '🎯 Optimizing route...',
      'handle_location_permission_tool': '📍 Handling location permission...',
      'request_location_permission_tool': '📍 Requesting location permission...'
    };
    
    return toolMessages[toolName] || '🔧 Using tools...';
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    if (this.eventSourceRef) {
      this.eventSourceRef.close();
      this.eventSourceRef = null;
    }
  }
}
