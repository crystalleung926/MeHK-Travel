import { ChatService } from '../services/ChatService';
import type { ChatMessage, StreamingMessage, ChatState } from '../services/ChatService';

export interface ChatControllerCallbacks {
  onStateChange: (state: Partial<ChatState>) => void;
  onError: (error: string | null) => void;
  onStreamingMessage: (message: StreamingMessage) => void;
}

export class ChatController {
  private chatService: ChatService;
  private callbacks: ChatControllerCallbacks;
  private state: ChatState;
  private currentMessageMetadata: any = {};

  constructor(callbacks: ChatControllerCallbacks) {
    this.chatService = new ChatService();
    this.callbacks = callbacks;
    this.state = {
      messages: [],
      streamingResponse: '',
      conversationId: null,
      humanIntervention: null,
      isProcessing: false,
      currentStatus: '',
      error: null
    };
  }

  /**
   * Update state and notify callbacks
   */
  private updateState(updates: Partial<ChatState>): void {
    this.state = { ...this.state, ...updates };
    this.callbacks.onStateChange(updates);
  }

  /**
   * Add a user message
   */
  addUserMessage(content: string): void {
    const userMessage: ChatMessage = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString()
    };
    
    this.updateState({
      messages: [...this.state.messages, userMessage]
    });
  }

  /**
   * Process text input
   */
  async processTextInput(text: string, userId: string, sessionId: string): Promise<void> {
    try {
      this.updateState({
        isProcessing: true,
        error: null,
        currentStatus: 'Processing text...'
      });

      for await (const message of this.chatService.processTextStream(
        text,
        userId,
        sessionId,
        this.state.conversationId
      )) {
        this.handleStreamingMessage(message);
      }
    } catch (error) {
      console.error('Text processing error:', error);
      this.updateState({
        error: `Text processing failed: ${error}`,
        isProcessing: false,
        currentStatus: ''
      });
    }
  }

  
  /**
   * Handle streaming messages from the backend
   */
  private handleStreamingMessage(message: StreamingMessage): void {
    console.log('Received streaming message:', message);
    
    switch (message.type) {
      case 'status_update':
        // Handle structured status updates for frontend processing
        if (message.data?.result?.success) {
          const result = message.data.result;
          
          // Store different types of structured data in current message metadata
          if (result.places && Array.isArray(result.places)) {
            this.currentMessageMetadata.places = result.places;
            console.log('Stored places data:', result.places.length, 'places');
          }
          
          if (result.events && Array.isArray(result.events)) {
            this.currentMessageMetadata.events = result.events;
            console.log('Stored events data:', result.events.length, 'events');
          }
          
          if (result.schedule && Array.isArray(result.schedule)) {
            this.currentMessageMetadata.schedule = result.schedule;
            console.log('Stored schedule data:', result.schedule.length, 'items');
          }
          
          if (result.plan && Array.isArray(result.plan)) {
            this.currentMessageMetadata.plan = result.plan;
            console.log('Stored plan data:', result.plan.length, 'items');
          }
          
          if (result.trip && Array.isArray(result.trip)) {
            this.currentMessageMetadata.trip = result.trip;
            console.log('Stored trip data:', result.trip.length, 'items');
          }
          
          if (result.itinerary && Array.isArray(result.itinerary)) {
            this.currentMessageMetadata.itinerary = result.itinerary;
            console.log('Stored itinerary data:', result.itinerary.length, 'items');
          }
          
          this.updateState({
            currentStatus: 'Processing...'
          });
        } else {
          // Regular status update - just set processing status
          this.updateState({ currentStatus: 'Processing...' });
        }
        break;
        
      case 'response_chunk':
        if (message.data?.chunk) {
          this.updateState({
            streamingResponse: this.state.streamingResponse + message.data.chunk
          });
        }
        break;
        
      case 'text':
        // Handle streaming text tokens
        console.log('Processing text message:', message.content);
        if (message.content) {
          const newResponse = this.state.streamingResponse + message.content;
          console.log('Updated streaming response:', newResponse);
          this.updateState({ streamingResponse: newResponse });
        }
        // Capture conversation ID from metadata
        if (message.metadata?.conversation_id && !this.state.conversationId) {
          this.updateState({ conversationId: message.metadata.conversation_id });
        }
        break;
        
      case 'tool':
        // Handle tool status messages as separate status updates
        this.updateState({
          currentStatus: message.message || 'Using tools...'
        });
        break;
        
      case 'human_intervention':
        // Handle human intervention requests (e.g., location permission)
        // First, save any accumulated streaming response as a message
        if (this.state.streamingResponse.trim()) {
          console.log('Saving streaming response as message:', this.state.streamingResponse);
          const assistantMessage: ChatMessage = {
            id: `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            role: 'assistant',
            content: this.state.streamingResponse,
            timestamp: new Date().toISOString(),
            metadata: { is_complete: false }
          };
          
          this.updateState({
            messages: [...this.state.messages, assistantMessage],
            streamingResponse: ''
          });
        }
        
        this.updateState({
          humanIntervention: message,
          currentStatus: 'Waiting for your input...'
        });
        break;
        
      case 'complete_response':
        // Handle complete final response
        if (message.content) {
          const assistantMessage: ChatMessage = {
            id: `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            role: 'assistant',
            content: message.content,
            timestamp: new Date().toISOString(),
            metadata: { 
              is_complete: true,
              ...this.currentMessageMetadata
            }
          };
          
          this.updateState({
            messages: [...this.state.messages, assistantMessage],
            streamingResponse: ''
          });
          
          // Reset metadata for next message
          this.currentMessageMetadata = {};
        }
        break;
        
      case 'complete':
        // Handle completion with final response
        if (message.response && !message.content) {
          const assistantMessage: ChatMessage = {
            id: `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            role: 'assistant',
            content: message.response,
            timestamp: new Date().toISOString(),
            metadata: { 
              is_complete: true,
              ...this.currentMessageMetadata
            }
          };
          
          this.updateState({
            messages: [...this.state.messages, assistantMessage],
            streamingResponse: ''
          });
          
          // Reset metadata for next message
          this.currentMessageMetadata = {};
        }
        
        // Capture conversation ID from metadata
        if (message.metadata?.conversation_id && !this.state.conversationId) {
          this.updateState({ conversationId: message.metadata.conversation_id });
        }
        break;
        
      case 'tool_status':
        this.updateState({
          currentStatus: message.data?.status || 'Using tools...'
        });
        break;
        
      case 'error':
        this.updateState({
          error: message.message || message.data?.error || 'Unknown error occurred',
          streamingResponse: ''
        });
        break;
    }

    // Notify callbacks
    this.callbacks.onStreamingMessage(message);
  }

  /**
   * Handle location permission response
   */
  async handleLocationPermissionResponse(granted: boolean): Promise<void> {
    if (!this.state.humanIntervention || this.state.humanIntervention.intervention_type !== 'location_permission') {
      return;
    }

    if (!this.state.conversationId) {
      this.updateState({ error: 'Conversation ID is missing for location request.' });
      return;
    }

    try {
      await this.chatService.handleLocationPermissionResponse(
        granted,
        this.state.humanIntervention.destination,
        this.state.conversationId,
        (message) => this.handleStreamingMessage(message),
        (error) => this.updateState({ error }),
        (isProcessing) => this.updateState({ isProcessing })
      );

      // Clear human intervention after handling
      this.updateState({ humanIntervention: null });
    } catch (error) {
      console.error('Location permission handling error:', error);
      this.updateState({ error: `Location permission handling failed: ${error}` });
    }
  }

  /**
   * Clear all messages and reset state
   */
  clearMessages(): void {
    this.currentMessageMetadata = {};
    this.updateState({
      messages: [],
      streamingResponse: '',
      error: null,
      conversationId: null,
      humanIntervention: null
    });
  }

  /**
   * Get current state
   */
  getState(): ChatState {
    return this.state;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.chatService.cleanup();
  }
}
