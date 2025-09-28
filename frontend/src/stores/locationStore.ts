import { create } from 'zustand';
import { requestLocationPermission, type LocationResult } from '../utils/locationUtils';

export interface LocationPermissionRequest {
  permission_granted: boolean;
  user_location?: { lat: number; lng: number } | null;
  destination?: { lat: number; lng: number };
  error_message?: string | null;
  conversation_id?: string;
}

export interface LocationPermissionResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: any;
}

interface LocationState {
  // State
  conversationId: string | null;
  isProcessing: boolean;
  currentLocation: { lat: number; lng: number } | null;
  error: string | null;
  
  // Actions
  setConversationId: (id: string) => void;
  handleLocationPermissionResponse: (
    granted: boolean,
    destination?: { lat: number; lng: number },
    onStreamingMessage?: (message: any) => void,
    onError?: (error: string) => void,
    onProcessingChange?: (isProcessing: boolean) => void
  ) => Promise<void>;
  requestLocationPermission: () => Promise<LocationResult>;
  getCurrentLocation: () => Promise<LocationResult>;
  validateCoordinates: (lat: number, lng: number) => boolean;
  formatLocationForAPI: (location: { lat: number; lng: number }) => LocationPermissionRequest['user_location'];
  isGeolocationSupported: () => boolean;
  setCurrentLocation: (location: { lat: number; lng: number } | null) => void;
  setError: (error: string | null) => void;
  setProcessing: (processing: boolean) => void;
  clearError: () => void;
}

export const useLocationStore = create<LocationState>((set, get) => ({
  // Initial state
  conversationId: null,
  isProcessing: false,
  currentLocation: null,
  error: null,
  
  // Set conversation ID
  setConversationId: (id: string) => {
    set({ conversationId: id });
  },
  
  // Handle location permission response
  handleLocationPermissionResponse: async (
    granted: boolean,
    destination?: { lat: number; lng: number },
    onStreamingMessage?: (message: any) => void,
    onError?: (error: string) => void,
    onProcessingChange?: (isProcessing: boolean) => void
  ) => {
    const { conversationId } = get();
    
    if (!conversationId) {
      const errorMsg = 'No conversation ID available';
      onError?.(errorMsg);
      set({ error: errorMsg });
      return;
    }

    try {
      set({ isProcessing: true });
      onProcessingChange?.(true);

      let locationData: { lat: number; lng: number } | null = null;
      let errorMessage: string | null = null;

      if (granted) {
        const result: LocationResult = await requestLocationPermission();
        locationData = result.location || null;
        errorMessage = result.error || null;
        
        // Update current location in store
        if (locationData) {
          set({ currentLocation: locationData });
        }
      }

      // Send the response back to the backend
      const response = await fetch('/api/v1/handle-location-permission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          permission_granted: granted,
          user_location: locationData,
          destination: destination,
          error_message: errorMessage,
          conversation_id: conversationId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Handle the response stream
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
              onStreamingMessage?.(data);
            } catch (e) {
              console.error('Error parsing streaming data:', e);
            }
          }
        }
      }

    } catch (error) {
      console.error('Location permission handling error:', error);
      const errorMsg = `Location permission handling failed: ${error}`;
      onError?.(errorMsg);
      set({ error: errorMsg });
    } finally {
      set({ isProcessing: false });
      onProcessingChange?.(false);
    }
  },
  
  // Request location permission
  requestLocationPermission: async () => {
    try {
      const result = await requestLocationPermission();
      
      if (result.location) {
        set({ currentLocation: result.location });
      }
      
      return result;
    } catch (error) {
      const errorMsg = `Failed to request location: ${error}`;
      set({ error: errorMsg });
      return {
        granted: false,
        error: errorMsg
      };
    }
  },
  
  // Get current location
  getCurrentLocation: async () => {
    try {
      return await requestLocationPermission();
    } catch (error) {
      const errorMsg = `Failed to get location: ${error}`;
      set({ error: errorMsg });
      return {
        granted: false,
        error: errorMsg
      };
    }
  },
  
  // Validate coordinates
  validateCoordinates: (lat: number, lng: number) => {
    return (
      typeof lat === 'number' &&
      typeof lng === 'number' &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180 &&
      !isNaN(lat) &&
      !isNaN(lng)
    );
  },
  
  // Format location for API
  formatLocationForAPI: (location: { lat: number; lng: number }) => {
    const { validateCoordinates } = get();
    
    if (!validateCoordinates(location.lat, location.lng)) {
      throw new Error('Invalid coordinates provided');
    }
    return location;
  },
  
  // Check if geolocation is supported
  isGeolocationSupported: () => {
    return 'geolocation' in navigator;
  },
  
  // Set current location
  setCurrentLocation: (location: { lat: number; lng: number } | null) => {
    set({ currentLocation: location });
  },
  
  // Set error
  setError: (error: string | null) => {
    set({ error });
  },
  
  // Set processing state
  setProcessing: (processing: boolean) => {
    set({ isProcessing: processing });
  },
  
  // Clear error
  clearError: () => {
    set({ error: null });
  },
}));

