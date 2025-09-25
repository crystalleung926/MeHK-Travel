import { create } from 'zustand';
import { ChatService } from '../services/ChatService';
import type { ChatMessage, StreamingMessage, ChatState } from '../services/ChatService';

interface ChatStoreState extends ChatState {
  // Input state
  chatInput: string;
  
  // Actions
  addUserMessage: (content: string) => void;
  sendMessage: (content: string, metadata?: any) => Promise<void>;
  handleStreamingMessage: (message: StreamingMessage) => void;
  handleLocationPermissionResponse: (granted: boolean) => Promise<void>;
  clearMessages: () => void;
  setChatInput: (input: string) => void;
  cleanup: () => void;
  
  // Internal state
  currentMessageMetadata: any;
  currentStreamingMessageId: string | null;
}

export const useChatStore = create<ChatStoreState>((set, get) => ({
  // Initial state
  messages: [],
  streamingResponse: '',
  conversationId: null,
  humanIntervention: null,
  isProcessing: false,
  currentStatus: '',
  error: null,
  chatInput: '',
  currentMessageMetadata: {},
  currentStreamingMessageId: null,
  
  // Add user message
  addUserMessage: (content: string) => {
    const userMessage: ChatMessage = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString()
    };
    
    set((state) => ({
      messages: [...state.messages, userMessage]
    }));
  },
  
  // Send message
  sendMessage: async (content: string, metadata: any = {}) => {
    console.log('📤 ChatStore: Starting sendMessage with content:', content);
    const { addUserMessage, currentMessageMetadata } = get();
    
    // Store metadata for this message
    const messageMetadata = { ...currentMessageMetadata, ...metadata };
    set({ currentMessageMetadata: messageMetadata });
    
    // Add user message
    addUserMessage(content);
    console.log('📝 ChatStore: User message added');
    
    // Set processing state
    set({ 
      isProcessing: true, 
      streamingResponse: '', 
      error: null,
      currentStatus: 'Sending message...'
    });
    console.log('⏳ ChatStore: Processing state set');
    
    try {
      const chatService = new ChatService();
      console.log('🔧 ChatStore: ChatService created');
      
      // Get current state
      const state = get();
      console.log('📊 ChatStore: Current state:', { conversationId: state.conversationId });
      
      // Use the processTextStream method
      console.log('🌊 ChatStore: Starting processTextStream...');
      for await (const message of chatService.processTextStream(
        content,
        'user123', // Default user ID
        'session456', // Default session ID
        state.conversationId
      )) {
        console.log('📨 ChatStore: Received streaming message:', message);
        get().handleStreamingMessage(message);
      }
      console.log('✅ ChatStore: processTextStream completed');
      
    } catch (error) {
      console.error('❌ ChatStore: Send message error:', error);
      set({ 
        error: `Failed to send message: ${error}`,
        isProcessing: false,
        currentStatus: ''
      });
    }
  },
  
  // Handle streaming message
  handleStreamingMessage: (message: StreamingMessage) => {
    const { messages, streamingResponse, currentStreamingMessageId } = get();
    
    if (message.type === 'text') {
      // Create streaming message if it doesn't exist
      if (!currentStreamingMessageId) {
        const streamingMessageId = `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const streamingMessage: ChatMessage = {
          id: streamingMessageId,
          role: 'assistant',
          content: message.content || '',
          timestamp: new Date().toISOString(),
          metadata: { is_complete: false }
        };
        
        set({
          messages: [...messages, streamingMessage],
          currentStreamingMessageId: streamingMessageId,
          streamingResponse: message.content || ''
        });
      } else {
        // Update existing streaming message
        const newContent = streamingResponse + (message.content || '');
        set({
          streamingResponse: newContent,
          messages: messages.map(msg => 
            msg.id === currentStreamingMessageId 
              ? { ...msg, content: newContent }
              : msg
          )
        });
      }
    } else if (message.type === 'complete') {
      // Finalize the streaming message
      const finalContent = (message as any).response || message.content || streamingResponse;
      const { currentMessageMetadata, currentStreamingMessageId } = get();
      
      if (currentStreamingMessageId) {
        // Update the existing streaming message
        console.log('🎯 ChatStore: Completing streaming message with metadata:', {
          currentMessageMetadata,
          messageMetadata: message.metadata,
          finalContent: finalContent.substring(0, 100)
        });
        
        set({
          messages: messages.map(msg => 
            msg.id === currentStreamingMessageId 
              ? { 
                  ...msg, 
                  content: finalContent,
                  metadata: {
                    ...msg.metadata,
                    ...message.metadata,
                    ...currentMessageMetadata,
                    is_complete: true
                  }
                }
              : msg
          ),
          streamingResponse: '',
          isProcessing: false,
          currentStatus: '',
          conversationId: (message as any).conversationId || get().conversationId,
          currentMessageMetadata: {},
          currentStreamingMessageId: null
        });
      } else {
        // Create new complete message if no streaming message exists
        const assistantMessage: ChatMessage = {
          id: `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          role: 'assistant',
          content: finalContent,
          timestamp: new Date().toISOString(),
          metadata: {
            ...message.metadata,
            ...currentMessageMetadata,
            is_complete: true
          }
        };
        
        set({
          messages: [...messages, assistantMessage],
          streamingResponse: '',
          isProcessing: false,
          currentStatus: '',
          conversationId: (message as any).conversationId || get().conversationId,
          currentMessageMetadata: {},
          currentStreamingMessageId: null
        });
      }
      
      // Handle human intervention if present
      if ((message as any).humanIntervention) {
        set({ humanIntervention: (message as any).humanIntervention });
      }
    } else if (message.type === 'human_intervention') {
      // Handle human intervention request
      set({ 
        humanIntervention: {
          type: (message as any).intervention_type || 'general',
          message: (message as any).message || 'I need your input to continue.',
          destination: (message as any).destination,
          context: (message as any).context
        }
      });
    } else if (message.type === 'status_update') {
      // Handle status updates (tool progress)
      const statusData = (message as any).data;
      if (statusData && statusData.status) {
        set({ currentStatus: statusData.status });
      }
      
      // Check if this status update contains structured event data
      if (statusData && statusData.result && statusData.result.success && statusData.result.event_data) {
        console.log('🎯 Found structured event data in status_update:', statusData.result.event_data);
        
        // Store the event data for when the streaming completes
        const newMetadata = {
          eventData: statusData.result.event_data,
          hasStructuredEvent: true,
          toolName: statusData.tool_name,
          success: statusData.result.success
        };
        
        console.log('🎯 ChatStore: Setting currentMessageMetadata:', newMetadata);
        set({ currentMessageMetadata: newMetadata });
      }
    } else if (message.type === 'error') {
      set({
        error: message.content || 'An error occurred',
        isProcessing: false,
        currentStatus: '',
        streamingResponse: ''
      });
    }
  },
  
  // Handle location permission response
  handleLocationPermissionResponse: async (granted: boolean) => {
    const { humanIntervention, conversationId } = get();
    
    if (!humanIntervention || !conversationId) {
      set({ error: 'Conversation ID is missing for location request.' });
      return;
    }
    
    try {
      const chatService = new ChatService();
      
      await chatService.handleLocationPermissionResponse(
        granted,
        humanIntervention.destination,
        conversationId,
        (message) => get().handleStreamingMessage(message),
        (error) => set({ error }),
        (isProcessing) => set({ isProcessing })
      );
      
      // Clear human intervention after handling
      set({ humanIntervention: null });
    } catch (error) {
      console.error('Location permission handling error:', error);
      set({ error: `Location permission handling failed: ${error}` });
    }
  },
  
  // Clear messages
  clearMessages: () => {
    set({
      messages: [],
      streamingResponse: '',
      error: null,
      conversationId: null,
      humanIntervention: null,
      currentMessageMetadata: {},
      chatInput: ''
    });
  },
  
  // Set chat input
  setChatInput: (input: string) => {
    set({ chatInput: input });
  },
  
  // Cleanup
  cleanup: () => {
    // ChatService cleanup if needed
    set({
      isProcessing: false,
      currentStatus: '',
      streamingResponse: '',
      error: null
    });
  },
}));
