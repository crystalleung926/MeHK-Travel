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
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: BlobPart[] = [];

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
   * Start recording voice using MediaRecorder (WebM/Opus), returns a stop function that resolves with Blob
   */
  startVoiceRecording(): Promise<() => Promise<Blob>> {
    return new Promise(async (resolve, reject) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = 'audio/webm;codecs=opus';
        const mediaRecorder = new MediaRecorder(stream, { mimeType });
        this.mediaRecorder = mediaRecorder;
        this.recordedChunks = [];

        mediaRecorder.ondataavailable = (e: BlobEvent) => {
          if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
        };

        mediaRecorder.start();

        resolve(async () => {
          return new Promise<Blob>((res) => {
            mediaRecorder.onstop = () => {
              const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
              // stop tracks
              stream.getTracks().forEach(t => t.stop());
              this.mediaRecorder = null;
              this.recordedChunks = [];
              res(blob);
            };
            mediaRecorder.stop();
          });
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  /**
   * Voice to LLM: record, transcribe via Web Speech API (fallback to STT backend later), then stream chat
   */
  async *voiceToLLMStream(
    userId: string,
    sessionId: string,
    conversationId: string | null
  ): AsyncGenerator<StreamingMessage, void, unknown> {
    // Use Web Speech API for dictation; fallback to manual record not included here
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      throw new Error('Speech recognition not supported');
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    const transcript: string = await new Promise((resolve, reject) => {
      recognition.onresult = (e: any) => {
        const t = e.results[e.results.length - 1][0].transcript;
        resolve(t);
      };
      recognition.onerror = (e: any) => reject(e.error || 'speech_error');
      recognition.start();
    });

    if (!transcript || !transcript.trim()) {
      throw new Error('Empty transcript');
    }

    for await (const msg of this.processTextStream(transcript, userId, sessionId, conversationId)) {
      yield msg;
    }
  }

  /**
   * Voice to endpoint: record audio and POST to a specific backend URL expecting audio upload
   */
  async voiceToEndpoint(url: string): Promise<Response> {
    const stop = await this.startVoiceRecording();
    const blob = await stop();
    const form = new FormData();
    form.append('file', blob, 'recording.webm');
    return fetch(url, { method: 'POST', body: form });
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
