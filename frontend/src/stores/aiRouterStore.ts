import { create } from 'zustand';
import AIRouterService from '../services/AIRouterService';

interface AIRouterState {
  // Voice & Speech state
  isRecording: boolean;
  isVoiceSupported: boolean;
  transcript: string;
  voiceError: string | null;
  isSpeaking: boolean;
  selectedLanguage: string;
  
  // AI processing state
  isProcessing: boolean;
  aiResponse: string;
  suggestedPlaces?: Array<{ 
    id?: string; 
    place_id?: string; 
    name: string; 
    location?: { lat: number; lng: number }; 
    latitude?: number; 
    longitude?: number; 
    description?: string; 
    distance?: number; 
    type?: string; 
    place_type?: string; 
    address?: string; 
    rating?: number; 
    open_now?: boolean; 
    phone?: string; 
    website?: string; 
    openingHours?: string; 
  }>;
  suggestedRoutes?: Array<{
    id: string;
    name?: string;
    description?: string;
    totalTravelTimeMinutes?: number;
    total_distance?: number;
    type?: string;
    transportation_mode?: string;
    estimatedArrivalTime?: string;
    navigationUrl?: string;
    mapData?: any;
    waypoints?: any[];
    steps?: any[];
  }>;
  navMessages: Array<{ id: string; text: string }>;
  
  
  // Location state
  currentLocation: { lat: number; lng: number } | null;
  locationUpdateInterval: NodeJS.Timeout | null;
  watchPositionId: number | null;
  isRealTimeTrackingEnabled: boolean;
  
  // Services
  aiRouterService: AIRouterService;
  
  // Speech recognition
  recognition: SpeechRecognition | null;
  
  // Actions
  initializeVoiceRecognition: () => void;
  startRecording: () => void;
  stopRecording: () => void;
  clearTranscript: () => void;
  setLanguage: (language: string) => void;
  
  // Location actions
  getCurrentLocation: () => Promise<void>;
  setCurrentLocation: (location: { lat: number; lng: number }) => void;
  startLocationTracking: () => void;
  stopLocationTracking: () => void;
  enableRealTimeTracking: () => void;
  disableRealTimeTracking: () => void;
  
  // AI actions
  handleAIQuery: (text: string) => Promise<void>;
  speakText: (text: string, options?: SpeechSynthesisUtteranceOptions) => void;
  cleanTextForTTS: (text: string) => string;
  clearResponse: () => void;
  pushNavMessage: (text: string) => void;
  replaceThinkingToast: (response: string) => void;
  
  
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
  selectedLanguage: 'en-US',
  isProcessing: false,
  aiResponse: '',
  suggestedPlaces: [],
  suggestedRoutes: [],
  navMessages: [],
  currentLocation: null,
  locationUpdateInterval: null,
  watchPositionId: null,
  isRealTimeTrackingEnabled: false,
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
      recognition.lang = get().selectedLanguage;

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
  
  // Set language
  setLanguage: (language: string) => {
    set({ selectedLanguage: language });
    // Update recognition language if it exists
    const { recognition } = get();
    if (recognition) {
      recognition.lang = language;
    }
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
      
    } catch (error) {
      console.error('🗺️ Location error:', error);
    }
  },
  
  // Set current location
  setCurrentLocation: (location) => {
    set({ currentLocation: location });
  },
  
  // Start location tracking (updates every 30 seconds)
  startLocationTracking: () => {
    const { stopLocationTracking, getCurrentLocation } = get();
    
    // Stop any existing tracking
    stopLocationTracking();
    
    // Get initial location
    getCurrentLocation();
    
    // Set up periodic updates
    const interval = setInterval(() => {
      getCurrentLocation();
    }, 30000); // Update every 30 seconds
    
    set({ locationUpdateInterval: interval });
    console.log('🗺️ Started location tracking');
  },
  
  // Stop location tracking
  stopLocationTracking: () => {
    const { locationUpdateInterval, watchPositionId } = get();
    if (locationUpdateInterval) {
      clearInterval(locationUpdateInterval);
      set({ locationUpdateInterval: null });
      console.log('🗺️ Stopped periodic location tracking');
    }
    if (watchPositionId !== null) {
      navigator.geolocation.clearWatch(watchPositionId);
      set({ watchPositionId: null, isRealTimeTrackingEnabled: false });
      console.log('🗺️ Stopped real-time location tracking');
    }
  },

  // Enable real-time GPS tracking for walking navigation
  enableRealTimeTracking: () => {
    if (!navigator.geolocation) {
      console.warn('🗺️ Geolocation not supported');
      return;
    }

    const { stopLocationTracking } = get();
    
    // Stop any existing tracking first
    stopLocationTracking();

    const options = {
      enableHighAccuracy: true, // Use GPS for better accuracy
      timeout: 10000, // 10 second timeout
      maximumAge: 0 // Always get fresh location
    };

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };

        const { currentLocation } = get();
        
        // Only update if location has changed significantly (> 5 meters)
        if (!currentLocation || 
            Math.abs(currentLocation.lat - newLocation.lat) > 0.00005 ||
            Math.abs(currentLocation.lng - newLocation.lng) > 0.00005) {
          
          console.log('🗺️ Real-time location update:', newLocation);
          set({ currentLocation: newLocation });

          // Update map center smoothly (you'll need to implement this in the map component)
          // This could trigger a map update event
        }
      },
      (error) => {
        console.error('🗺️ Real-time location error:', error);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            console.warn('🗺️ Location permission denied');
            break;
          case error.POSITION_UNAVAILABLE:
            console.warn('🗺️ Location information unavailable');
            break;
          case error.TIMEOUT:
            console.warn('🗺️ Location request timeout');
            break;
        }
      },
      options
    );

    set({ 
      watchPositionId: watchId, 
      isRealTimeTrackingEnabled: true 
    });
    console.log('🗺️ Started real-time GPS tracking for walking navigation');
  },

  // Disable real-time tracking (fallback to periodic updates)
  disableRealTimeTracking: () => {
    const { watchPositionId } = get();
    if (watchPositionId !== null) {
      navigator.geolocation.clearWatch(watchPositionId);
      set({ watchPositionId: null, isRealTimeTrackingEnabled: false });
      console.log('🗺️ Disabled real-time GPS tracking');
      
      // Restart periodic tracking
      get().startLocationTracking();
    }
  },
  
  // Handle AI query
  handleAIQuery: async (text: string) => {
    if (!text.trim()) return;
    
    const { aiRouterService } = get();
    let { currentLocation } = get();
    
    set({ 
      isProcessing: true, 
      aiResponse: '',
      transcript: '' // Clear transcript when processing
    });
    
    // Show thinking toast immediately
    get().pushNavMessage('🤔 Thinking...');
    
    // Ensure we have current location - fetch if not available
    if (!currentLocation) {
      console.log('🗺️ AI Router: No location available, fetching...');
      try {
        await get().getCurrentLocation();
        currentLocation = get().currentLocation;
        console.log('🗺️ AI Router: Location fetched:', currentLocation);
      } catch (error) {
        console.warn('🗺️ AI Router: Failed to get location:', error);
      }
    }
    
    try {
      console.log('🗺️ AI Router: Sending query:', text);
      console.log('🗺️ AI Router: Using location:', currentLocation);
      
      const request = {
        text: text,
        user_id: aiRouterService.generateUserId(),
        session_id: aiRouterService.generateSessionId(),
        user_location: currentLocation || undefined
      };
      
      let fullResponse = '';
      
      for await (const message of aiRouterService.streamTextToAIRouter(request)) {
        console.log('🗺️ AI Router: Received message:', message);
        console.log('🗺️ AI Router: Message type:', message.type);
        if (message.type === 'complete') {
          console.log('🗺️ AI Router: Complete message metadata:', JSON.stringify(message.metadata, null, 2));
        }
        
        if (message.type === 'complete') {
          fullResponse = message.response || fullResponse;
          set({ aiResponse: fullResponse });
          
          // Extract places from metadata state_data
          console.log('🗺️ AI Router: Full message metadata:', message.metadata);
          console.log('🗺️ AI Router: State data:', message.metadata?.state_data);
          console.log('🗺️ AI Router: Places in state data:', message.metadata?.state_data?.places);
          
          if (message.metadata?.state_data?.places) {
            const places = message.metadata.state_data.places.map((place: any) => {
              // Handle different location formats
              let location = undefined;
              if (place.latitude && place.longitude) {
                // Format from StateData (PlaceData model)
                location = { lat: place.latitude, lng: place.longitude };
              } else if (place.position?.lat && place.position?.lng) {
                // Format from Google Places API (direct from tool)
                location = { lat: place.position.lat, lng: place.position.lng };
              }
              
              console.log('🗺️ Processing place:', place.name, 'location:', location, 'raw place data:', place);
              
              return {
                id: place.id || place.place_id,
                place_id: place.place_id,
                name: place.name,
                location: location,
                latitude: place.latitude,
                longitude: place.longitude,
                description: place.description,
                distance: place.distance,
                type: place.place_type || place.category,
                place_type: place.place_type,
                address: place.address,
                rating: place.rating,
                open_now: place.open_now,
                phone: place.phone,
                website: place.website,
                openingHours: place.opening_hours
              };
            });
            set({ suggestedPlaces: places });
            console.log('🗺️ AI Router: Extracted places from state_data:', places);
          } else {
            console.log('🗺️ AI Router: No places found in metadata.state_data.places');
            // Clear any existing places if no new ones are found
            set({ suggestedPlaces: [] });
          }
          
          // Extract routes from metadata state_data
          console.log('🗺️ AI Router: Routes in state data:', message.metadata?.state_data?.routes);
          if (message.metadata?.state_data?.routes) {
            const routes = message.metadata.state_data.routes.map((route: any) => ({
              id: route.id || route.route_id || `route-${Date.now()}`,
              name: route.name,
              description: route.description,
              totalTravelTimeMinutes: route.totalTravelTimeMinutes || route.total_duration,
              total_distance: route.total_distance,
              type: route.type || route.transportation_mode,
              transportation_mode: route.transportation_mode || route.type,
              estimatedArrivalTime: route.estimatedArrivalTime,
              navigationUrl: route.navigationUrl || route.map_url,
              mapData: route.mapData,
              waypoints: route.waypoints,
              steps: route.steps
            }));
            set({ suggestedRoutes: routes });
            console.log('🗺️ AI Router: Extracted routes from state_data:', routes);
          } else {
            console.log('🗺️ AI Router: No routes found in metadata.state_data.routes');
            // Clear any existing routes if no new ones are found
            set({ suggestedRoutes: [] });
          }
          
          // Replace thinking toast with actual response
          if (fullResponse.trim()) {
            get().replaceThinkingToast(fullResponse);
          }
          
          // Prefer backend TTS if available; fallback to Web Speech
          if (fullResponse.trim()) {
            try {
              const cleanedText = get().cleanTextForTTS(fullResponse);
              const audioBlob = await aiRouterService.textToSpeech(cleanedText, get().selectedLanguage);
              const audioUrl = URL.createObjectURL(audioBlob);
              const audio = new Audio(audioUrl);
              set({ isSpeaking: true });
              audio.onended = () => {
                set({ isSpeaking: false });
                URL.revokeObjectURL(audioUrl);
              };
              audio.onerror = () => {
                set({ isSpeaking: false });
                URL.revokeObjectURL(audioUrl);
              };
              await audio.play();
            } catch (e) {
              // Fallback to browser speech synthesis
              const cleanedText = get().cleanTextForTTS(fullResponse);
              get().speakText(cleanedText);
            }
          }
        } else if ((message.type === 'tool_status' && message.result) || (message.type === 'status_update' && message.data)) {
          const payload = message.result || message.data;
          if (!payload) continue;

          // Handle map route updates
          if (payload.action === 'calculate_route' && payload.waypoints) {
            try {
              const { calculateRoute } = (await import('./routerMapStore')).useRouterMapStore.getState();
              await calculateRoute(payload.waypoints);
            } catch (e) {
              console.warn('AI Router: failed to calculate route from status update', e);
            }
          }

          // Handle markers
          if (payload.action === 'add_marker' && payload.marker_data) {
            try {
              const { addMarker } = (await import('./routerMapStore')).useRouterMapStore.getState();
              addMarker(payload.marker_data);
            } catch (e) {
              console.warn('AI Router: failed to add marker from status update', e);
            }
          }

          // Handle suggested places/cards
          if (payload.suggestions || payload.places || payload.events) {
            const suggestions = payload.suggestions || payload.places || payload.events;
            set({ suggestedPlaces: suggestions });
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
  
  // Clean text for TTS - remove formatting, links, emojis
  cleanTextForTTS: (text: string): string => {
    return text
      // Remove star ratings (⭐ 3.6/5, ⭐ 5.0/5, etc.)
      .replace(/⭐\s*[\d.]+\/5/g, '')
      // Remove distance information (701m away, 716m away, etc.)
      .replace(/\(\d+m away\)/g, '')
      .replace(/\d+m away/g, '')
      // Remove Google Maps links [View on Google Maps](...)
      .replace(/\[View on Google Maps\]\([^)]+\)/g, '')
      // Remove photo links ![Photo](...)
      .replace(/!\[Photo\]\([^)]+\)/g, '')
      // Remove other markdown links [text](url)
      .replace(/\[[^\]]*\]\([^)]+\)/g, '')
      // Remove addresses in Hong Kong format (香港元朗...)
      .replace(/\|\s*香港[^|]*(?=\s|$)/g, '')
      // Remove opening status indicators
      .replace(/⚠️\s*Currently closed/g, '')
      .replace(/Currently closed/g, '')
      // Remove emojis and special characters commonly used in formatting
      .replace(/[⭐🗺️📍🚶‍♂️⚠️🏢🏪🏬]/g, '')
      // Remove numbered list formatting (1. 2. 3. etc.)
      .replace(/^\d+\.\s*/gm, '')
      // Remove pipes used for separating info
      .replace(/\s*\|\s*/g, ' ')
      // Remove extra whitespace and line breaks
      .replace(/\s+/g, ' ')
      .trim();
  },

  // Text-to-speech
  speakText: (text: string, options: SpeechSynthesisUtteranceOptions = {}) => {
    if (!('speechSynthesis' in window)) {
      console.warn('🔊 Text-to-speech not supported');
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Clean text before speaking
    const cleanedText = get().cleanTextForTTS(text);
    const utterance = new SpeechSynthesisUtterance(cleanedText);
    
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

  // Push navigation toast message - clear old ones when new thinking starts
  pushNavMessage: (text: string) => {
    const id = `nav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((state) => {
      // If this is a thinking message, clear all previous messages
      if (text.includes('🤔') || text.includes('Thinking')) {
        return { navMessages: [{ id, text }] };
      }
      // Otherwise, add to existing messages (keep last 3)
      const next = [...state.navMessages, { id, text }];
      return { navMessages: next.slice(-3) };
    });
  },

  // Replace thinking toast with actual response
  replaceThinkingToast: (response: string) => {
    set((state) => {
      const updated = state.navMessages.map(msg => 
        msg.text.includes('🤔') || msg.text.includes('Thinking') 
          ? { ...msg, text: response }
          : msg
      );
      return { navMessages: updated };
    });
  },
  
  
  // Cleanup
  cleanup: () => {
    const { recognition, isRecording, stopLocationTracking } = get();
    
    if (recognition && isRecording) {
      recognition.stop();
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    // Stop all location tracking
    stopLocationTracking();
    
    set({
      isRecording: false,
      transcript: '',
      aiResponse: '',
      voiceError: null,
      isProcessing: false,
      watchPositionId: null,
      isRealTimeTrackingEnabled: false
    });
  }
}));
