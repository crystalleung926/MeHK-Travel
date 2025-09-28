import { create } from 'zustand';
import AIRouterService from '../services/AIRouterService';

interface AIRouterState {
  // Voice & Speech state
  isRecording: boolean;
  isVoiceSupported: boolean;
  transcript: string;
  voiceError: string | null;
  isSpeaking: boolean;
  
  // AI processing state
  isProcessing: boolean;
  aiResponse: string;
  
  // Location state
  currentLocation: { lat: number; lng: number } | null;
  
  // Services
  aiRouterService: AIRouterService;
  
  // Speech recognition
  recognition: SpeechRecognition | null;
  
  // Actions
  initializeVoiceRecognition: () => void;
  startRecording: () => void;
  stopRecording: () => void;
  clearTranscript: () => void;
  
  // Location actions
  getCurrentLocation: () => Promise<void>;
  setCurrentLocation: (location: { lat: number; lng: number }) => void;
  
  // AI actions
  handleAIQuery: (text: string) => Promise<void>;
  speakText: (text: string, options?: SpeechSynthesisUtteranceOptions) => void;
  clearResponse: () => void;
  
  // Cleanup
  cleanup: () => void;
}

interface SpeechSynthesisUtteranceOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: SpeechSynthesisVoice;
}

export const useAIRouterStore = create<AIRouterState>((set, get) => ({
  // Initial state
  isRecording: false,
  isVoiceSupported: false,
  transcript: '',
  voiceError: null,
  isSpeaking: false,
  isProcessing: false,
  aiResponse: '',
  currentLocation: null,
  aiRouterService: new AIRouterService(),
  recognition: null,
  
  // Initialize voice recognition
  initializeVoiceRecognition: () => {
    const SpeechRecognition = 
      (window as any).SpeechRecognition || 
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        console.log('🎤 Speech recognition started');
        set({ isRecording: true, voiceError: null });
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        console.log('🎤 Speech recognition result:', transcript);
        
        set({ transcript });
        
        // Auto-handle transcript
        if (transcript.trim()) {
          get().handleAIQuery(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('🎤 Speech recognition error:', event.error);
        set({ 
          voiceError: `Speech recognition error: ${event.error}`,
          isRecording: false 
        });
      };

      recognition.onend = () => {
        console.log('🎤 Speech recognition ended');
        set({ isRecording: false });
      };

      set({ 
        recognition,
        isVoiceSupported: true 
      });

      // Load voices for text-to-speech
      if ('speechSynthesis' in window) {
        const loadVoices = () => {
          const voices = window.speechSynthesis.getVoices();
          console.log('🔊 Available voices:', voices.length);
        };

        if (window.speechSynthesis.getVoices().length > 0) {
          loadVoices();
        } else {
          window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
        }
      }
    } else {
      set({ 
        isVoiceSupported: false,
        voiceError: 'Speech recognition not supported in this browser'
      });
      console.warn('🎤 Speech recognition not supported');
    }
  },
  
  // Start recording
  startRecording: () => {
    const { recognition, isVoiceSupported } = get();
    
    if (!recognition || !isVoiceSupported) {
      set({ voiceError: 'Speech recognition not available' });
      return;
    }

    try {
      set({ transcript: '', voiceError: null });
      recognition.start();
    } catch (err) {
      console.error('🎤 Error starting recognition:', err);
      set({ voiceError: 'Failed to start recording' });
    }
  },
  
  // Stop recording
  stopRecording: () => {
    const { recognition, isRecording } = get();
    
    if (recognition && isRecording) {
      recognition.stop();
    }
  },
  
  // Clear transcript
  clearTranscript: () => {
    set({ transcript: '', voiceError: null });
  },
  
  // Get current location
  getCurrentLocation: async () => {
    if (!navigator.geolocation) {
      console.warn('Geolocation not supported');
      return;
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const location = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      set({ currentLocation: location });
      console.log('🗺️ Current location:', location);
    } catch (error) {
      console.error('🗺️ Location error:', error);
    }
  },
  
  // Set current location
  setCurrentLocation: (location) => {
    set({ currentLocation: location });
  },
  
  // Handle AI query
  handleAIQuery: async (text: string) => {
    if (!text.trim()) return;
    
    const { aiRouterService, currentLocation } = get();
    
    set({ 
      isProcessing: true, 
      aiResponse: '',
      transcript: '' // Clear transcript when processing
    });
    
    try {
      console.log('🗺️ AI Router: Sending query:', text);
      
      const request = {
        text: text,
        user_id: aiRouterService.generateUserId(),
        session_id: aiRouterService.generateSessionId(),
        user_location: currentLocation || undefined
      };
      
      let fullResponse = '';
      
      for await (const message of aiRouterService.streamTextToAIRouter(request)) {
        console.log('🗺️ AI Router: Received message:', message);
        
        if (message.type === 'text') {
          fullResponse += message.content || '';
          set({ aiResponse: fullResponse });
        } else if (message.type === 'complete') {
          fullResponse = message.response || fullResponse;
          set({ aiResponse: fullResponse });
          
          // Use Text-to-Speech to speak the response
          if (fullResponse.trim()) {
            get().speakText(fullResponse);
          }
        } else if (message.type === 'tool_status' && message.result) {
          // Handle route data - this will be handled by the map component
          if (message.result.action === 'calculate_route' && message.result.waypoints) {
            console.log('🗺️ AI Router: Route data received:', message.result.waypoints);
            // The map component will listen to this data
          }
        } else if (message.type === 'error') {
          console.error('🗺️ AI Router: Error from backend:', message.error);
          set({ aiResponse: message.message || 'Sorry, I encountered an error. Please try again.' });
        }
      }
      
    } catch (error) {
      console.error('🗺️ AI Router: Error:', error);
      set({ aiResponse: 'Sorry, I encountered an error. Please try again.' });
    } finally {
      set({ isProcessing: false });
    }
  },
  
  // Text-to-speech
  speakText: (text: string, options: SpeechSynthesisUtteranceOptions = {}) => {
    if (!('speechSynthesis' in window)) {
      console.warn('🔊 Text-to-speech not supported');
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Apply options
    utterance.rate = options.rate ?? 0.9;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 0.8;

    // Try to use a preferred voice
    if (options.voice) {
      utterance.voice = options.voice;
    } else {
      const voices = window.speechSynthesis.getVoices();
      
      // Prefer female voices or specific high-quality voices
      const preferredVoice = voices.find(voice => 
        voice.name.includes('Female') || 
        voice.name.includes('Samantha') ||
        voice.name.includes('Karen') ||
        voice.name.includes('Moira') ||
        voice.name.includes('Google') ||
        voice.lang.startsWith('en')
      );

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
    }

    utterance.onstart = () => {
      console.log('🔊 Started speaking:', text.substring(0, 50) + '...');
      set({ isSpeaking: true });
    };

    utterance.onend = () => {
      console.log('🔊 Finished speaking');
      set({ isSpeaking: false });
    };

    utterance.onerror = (event) => {
      console.error('🔊 Speech synthesis error:', event.error);
    };

    window.speechSynthesis.speak(utterance);
  },
  
  // Clear response
  clearResponse: () => {
    set({ aiResponse: '' });
  },
  
  // Cleanup
  cleanup: () => {
    const { recognition, isRecording } = get();
    
    if (recognition && isRecording) {
      recognition.stop();
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    set({
      isRecording: false,
      transcript: '',
      aiResponse: '',
      voiceError: null,
      isProcessing: false
    });
  }
}));
