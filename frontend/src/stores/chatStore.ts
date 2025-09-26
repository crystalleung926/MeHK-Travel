import { create } from 'zustand';
import { ChatService } from '../services/ChatService';
import type { ChatMessage, StreamingMessage, ChatState } from '../services/ChatService';
import { checkLocationPermission } from '../utils/locationUtils';

interface ChatStoreState extends ChatState {
  // Input state
  chatInput: string;
  
  // Location permission state
  locationPermissionGranted: boolean | null;
  
  // Actions
  addUserMessage: (content: string) => void;
  sendMessage: (content: string) => Promise<void>;
  handleStreamingMessage: (message: StreamingMessage) => void;
  handleLocationPermissionResponse: (granted: boolean) => Promise<void>;
  checkLocationPermissionStatus: () => Promise<void>;
  clearMessages: () => void;
  setChatInput: (input: string) => void;
  cleanup: () => void;
  
  // Internal state
  currentStreamingMessageId: string | null;
  userId: string;
  sessionId: string;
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
  currentStreamingMessageId: null,
  userId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  locationPermissionGranted: null,
  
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
  sendMessage: async (content: string) => {
    console.log('📤 ChatStore: Starting sendMessage with content:', content);
    const { addUserMessage } = get();
    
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
      
      // Use the processTextStream method with stored IDs
      console.log('🌊 ChatStore: Starting processTextStream...');
      for await (const message of chatService.processTextStream(
        content,
        state.userId,
        state.sessionId,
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
    
    console.log('🔄 ChatStore: handleStreamingMessage called:', {
      type: message.type,
      currentStreamingMessageId,
      messagesCount: messages.length,
      hasContent: !!message.content,
      hasInterventionRequired: !!(message as any).intervention_required,
      hasInterventionData: !!(message as any).intervention_data,
      hasHumanIntervention: !!(message as any).humanIntervention
    });
    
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
        
        console.log('🆕 ChatStore: Creating new streaming message:', streamingMessageId);
        set({
          messages: [...messages, streamingMessage],
          currentStreamingMessageId: streamingMessageId,
          streamingResponse: message.content || ''
        });
      } else {
        // Update existing streaming message
        const newContent = streamingResponse + (message.content || '');
        console.log('📝 ChatStore: Updating existing streaming message:', currentStreamingMessageId);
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
      const finalContent = (message as any).response || streamingResponse || message.content;
      const { currentStreamingMessageId, messages } = get();
      
      console.log('🎯 ChatStore: Completing streaming message:', {
        currentStreamingMessageId,
        messagesCount: messages.length,
        finalContent: finalContent.substring(0, 100),
        messageMetadata: message.metadata
      });
      
      if (currentStreamingMessageId) {
        // Update the existing streaming message
        console.log('🔄 ChatStore: Updating existing streaming message:', currentStreamingMessageId);
        
        set({
          messages: messages.map(msg => 
            msg.id === currentStreamingMessageId 
              ? { 
                  ...msg, 
                  content: finalContent,
                  metadata: {
                    ...msg.metadata,
                    ...message.metadata,
                    is_complete: true
                  }
                }
              : msg
          ),
          streamingResponse: '',
          isProcessing: false,
          currentStatus: '',
          conversationId: (message as any).conversationId || get().conversationId,
          currentStreamingMessageId: null
        });
      } else {
        // Check if there's already a recent assistant message we should update
        const lastAssistantMessage = messages.filter(msg => msg.role === 'assistant').pop();
        
        if (lastAssistantMessage && !lastAssistantMessage.metadata?.is_complete) {
          // Update the last assistant message instead of creating a new one
          console.log('🔄 ChatStore: Updating last assistant message:', lastAssistantMessage.id);
          
          set({
            messages: messages.map(msg => 
              msg.id === lastAssistantMessage.id 
                ? { 
                    ...msg, 
                    content: finalContent,
                    metadata: {
                      ...msg.metadata,
                      ...message.metadata,
                      is_complete: true
                    }
                  }
                : msg
            ),
            streamingResponse: '',
            isProcessing: false,
            currentStatus: '',
            conversationId: (message as any).conversationId || get().conversationId,
            currentStreamingMessageId: null
          });
        } else {
          // Create new complete message if no streaming message exists
          console.log('🆕 ChatStore: Creating new complete message');
          
          const assistantMessage: ChatMessage = {
            id: `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            role: 'assistant',
            content: finalContent,
            timestamp: new Date().toISOString(),
            metadata: {
              ...message.metadata,
              is_complete: true
            }
          };
          
          set({
            messages: [...messages, assistantMessage],
            streamingResponse: '',
            isProcessing: false,
            currentStatus: '',
            conversationId: (message as any).conversationId || get().conversationId,
            currentStreamingMessageId: null
          });
        }
      }
      
      // Handle human intervention if present
      if ((message as any).humanIntervention) {
        set({ humanIntervention: (message as any).humanIntervention });
      }
      
      // Handle intervention_data from backend state
      if ((message as any).intervention_required && (message as any).intervention_data) {
        const interventionData = (message as any).intervention_data;
        const { locationPermissionGranted } = get();
        
        console.log('🔍 ChatStore: Processing intervention_data:', interventionData);
        console.log('🔍 ChatStore: Current locationPermissionGranted:', locationPermissionGranted);
        
        // Extract conversation_id from metadata if available
        const conversationId = (message as any).metadata?.conversation_id || (message as any).conversationId;
        if (conversationId) {
          console.log('🔍 ChatStore: Setting conversationId from intervention metadata:', conversationId);
          set({ conversationId });
        }
        
        set({ 
          humanIntervention: {
            type: interventionData.type || 'location_permission',
            message: interventionData.message || 'I need your input to continue.',
            destination: interventionData.destination,
            context: interventionData.context
          }
        });
        
        console.log('🔍 ChatStore: Set humanIntervention to:', {
          type: interventionData.type || 'location_permission',
          message: interventionData.message || 'I need your input to continue.',
          destination: interventionData.destination,
          context: interventionData.context
        });
        
        // Don't auto-handle location permission - let user click manually
        // This gives users control over when to share their location
      }
    } else if (message.type === 'human_intervention') {
      // Handle human intervention request
      
      // Extract conversation_id from metadata if available
      const conversationId = (message as any).metadata?.conversation_id || (message as any).conversationId;
      if (conversationId) {
        console.log('🔍 ChatStore: Setting conversationId from human_intervention metadata:', conversationId);
        set({ conversationId });
      }
      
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
      console.log('📊 ChatStore: status_update received:', {
        statusData,
        currentStreamingMessageId,
        messagesCount: messages.length
      });
      
      if (statusData && statusData.message) {
        set({ currentStatus: statusData.message });
      }
    } else if (message.type === 'error') {
      console.error('❌ ChatStore: Error message received:', message);
      set({
        error: message.message || message.content || 'An error occurred',
        isProcessing: false,
        currentStatus: '',
        streamingResponse: ''
      });
    }
  },
  
  // Handle location permission response
  handleLocationPermissionResponse: async (granted: boolean) => {
    const { humanIntervention, conversationId, locationPermissionGranted } = get();
    
    if (!humanIntervention || !conversationId) {
      set({ error: 'Conversation ID is missing for location request.' });
      return;
    }
    
    // If permission is already granted, automatically proceed
    if (locationPermissionGranted === true && granted) {
      console.log('📍 Location permission already granted, proceeding automatically');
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
  
  // Check location permission status
  checkLocationPermissionStatus: async () => {
    try {
      const granted = await checkLocationPermission();
      set({ locationPermissionGranted: granted });
      console.log('📍 Location permission status:', granted);
    } catch (error) {
      console.error('Error checking location permission:', error);
      set({ locationPermissionGranted: false });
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
      chatInput: '',
      userId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      locationPermissionGranted: null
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
