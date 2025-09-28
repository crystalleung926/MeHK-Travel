/**
 * AI Router Service
 * Handles communication with the AI Router backend
 */

export interface AIRouterRequest {
  text: string;
  user_id: string;
  session_id: string;
  user_location?: { lat: number; lng: number };
}

export interface AIRouterStreamMessage {
  type: 'text' | 'complete' | 'tool_status' | 'status_update' | 'tool' | 'human_intervention' | 'error';
  content?: string;
  response?: string;
  tool_name?: string;
  status?: string;
  result?: any;
  message?: string;
  error?: string;
  metadata?: any;
  data?: any;
}

export interface LocationAssistanceRequest {
  user_location: { lat: number; lng: number };
  assistance_type: 'general' | 'mtr' | 'restaurant' | 'hospital' | 'police' | 'pharmacy';
  radius?: number;
}

export interface LocationAssistanceResponse {
  success: boolean;
  user_location: { lat: number; lng: number };
  assistance_type: string;
  radius: number;
  message: string;
  suggestions: Array<{
    name: string;
    location: { lat: number; lng: number };
    distance: number;
    type: string;
    description?: string;
  }>;
}

export class AIRouterService {
  private baseUrl = '/api/v1/ai-router';

  /**
   * Stream text input to AI Router
   */
  async *streamTextToAIRouter(request: AIRouterRequest): AsyncGenerator<AIRouterStreamMessage, void, unknown> {
    try {
      const response = await fetch(`${this.baseUrl}/stream-text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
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
              yield data as AIRouterStreamMessage;
            } catch (e) {
              console.error('Error parsing AI Router streaming data:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('AI Router streaming error:', error);
      yield {
        type: 'error',
        message: `AI Router streaming failed: ${error}`,
        error: String(error)
      };
    }
  }

  /**
   * Get location-based assistance
   */
  async getLocationAssistance(request: LocationAssistanceRequest): Promise<LocationAssistanceResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/get-location-assistance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Location assistance error:', error);
      throw error;
    }
  }

  /**
   * Check AI Router health
   */
  async healthCheck(): Promise<{ status: string; service: string; version: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('AI Router health check error:', error);
      throw error;
    }
  }

  /**
   * Convert text to speech via backend and return an audio Blob (MP3)
   */
  async textToSpeech(text: string, languageCode: string = 'en-US'): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language_code: languageCode })
    });

    if (!response.ok) {
      throw new Error(`TTS failed: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return new Blob([arrayBuffer], { type: 'audio/mpeg' });
  }

  /**
   * Generate unique user ID
   */
  generateUserId(): string {
    return `router_user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate unique session ID
   */
  generateSessionId(): string {
    return `router_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export default AIRouterService;

