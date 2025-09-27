/**
 * Location Controller
 * Handles location permission requests and responses
 */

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

export class LocationController {
  private conversationId: string | null = null;

  constructor(conversationId?: string) {
    this.conversationId = conversationId || null;
  }

  /**
   * Set the conversation ID for this controller instance
   */
  setConversationId(conversationId: string): void {
    this.conversationId = conversationId;
  }

  /**
   * Handle location permission response from user
   */
  async handleLocationPermissionResponse(
    granted: boolean,
    destination?: { lat: number; lng: number },
    onStreamingMessage?: (message: any) => void,
    onError?: (error: string) => void,
    onProcessingChange?: (isProcessing: boolean) => void
  ): Promise<void> {
    if (!this.conversationId) {
      onError?.('No conversation ID available');
      return;
    }

    try {
      onProcessingChange?.(true);

      let locationData: { lat: number; lng: number } | null = null;
      let errorMessage: string | null = null;

      if (granted) {
        // Use the improved GPS location detection
        try {
          console.log('📍 Requesting GPS location with high accuracy...');
          
          if (!navigator.geolocation) {
            throw new Error('Geolocation not supported');
          }
          
          // Try multiple times to get GPS location
          let attempts = 0;
          const maxAttempts = 3;
          let position: GeolocationPosition | null = null;
          
          while (attempts < maxAttempts && !position) {
            attempts++;
            console.log(`📍 GPS attempt ${attempts}/${maxAttempts}`);
            
            try {
              position = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                  enableHighAccuracy: true, // Force GPS, not IP-based
                  timeout: 30000, // 30 seconds for GPS to get a fix
                  maximumAge: 0 // Always get fresh location
                });
              });
              
              const accuracy = position.coords.accuracy;
              console.log('📍 GPS Location detected:', {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                accuracy: accuracy,
                altitude: position.coords.altitude,
                timestamp: new Date(position.timestamp).toISOString()
              });
              
              // Check if this is GPS location (high accuracy) or IP-based (low accuracy)
              if (accuracy > 500) { // More than 500m accuracy is likely IP-based
                console.warn('⚠️ Low accuracy location detected, might be IP-based');
                if (attempts < maxAttempts) {
                  console.log('📍 Retrying for better GPS accuracy...');
                  position = null; // Reset to try again
                  await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
                  continue;
                }
              } else {
                console.log('✅ High accuracy GPS location obtained!');
              }
            } catch (attemptError) {
              console.error(`📍 GPS attempt ${attempts} failed:`, attemptError);
              if (attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds
              }
            }
          }
          
          if (position) {
            const location = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            console.log('📍 Final GPS location:', {
              lat: location.lat,
              lng: location.lng,
              accuracy: position.coords.accuracy
            });
            locationData = location;
            errorMessage = null;
          } else {
            throw new Error('Failed to get GPS location after multiple attempts');
          }
          
        } catch (error) {
          console.error('📍 GPS location error:', error);
          locationData = null;
          errorMessage = error instanceof Error ? error.message : 'GPS location request failed';
        }
      }

      // Prepare the request data
      const requestData = {
        permission_granted: granted,
        user_location: locationData,
        destination: destination,
        error_message: errorMessage,
        conversation_id: this.conversationId
      };
      
      console.log('📍 Sending location data to backend:', requestData);
      
      // Send the response back to the backend
      const response = await fetch('/api/v1/handle-location-permission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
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
      onError?.(`Location permission handling failed: ${error}`);
    } finally {
      onProcessingChange?.(false);
    }
  }

  /**
   * Request location permission from user
   */
  async requestLocationPermission(): Promise<LocationResult> {
    return await requestLocationPermission();
  }

  /**
   * Check if geolocation is supported
   */
  isGeolocationSupported(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Get current location with error handling
   */
  async getCurrentLocation(): Promise<LocationResult> {
    try {
      return await requestLocationPermission();
    } catch (error) {
      return {
        granted: false,
        error: `Failed to get location: ${error}`
      };
    }
  }

  /**
   * Validate location coordinates
   */
  validateCoordinates(lat: number, lng: number): boolean {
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
  }

  /**
   * Format location data for API requests
   */
  formatLocationForAPI(location: { lat: number; lng: number }): LocationPermissionRequest['user_location'] {
    if (!this.validateCoordinates(location.lat, location.lng)) {
      throw new Error('Invalid coordinates provided');
    }
    return location;
  }
}
