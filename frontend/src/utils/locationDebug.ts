/**
 * Location Debug Utility
 * Uses Google Maps JavaScript API for accurate location detection
 */

export interface LocationDebugResult {
  success: boolean;
  method: 'browser' | 'google_maps';
  coordinates?: {
    lat: number;
    lng: number;
  };
  accuracy?: number;
  error?: string;
  details: {
    browserLocation?: {
      lat: number;
      lng: number;
      accuracy: number;
      timestamp: number;
    };
    googleMapsLocation?: {
      lat: number;
      lng: number;
      accuracy: number;
      timestamp: number;
    };
    comparison?: {
      distance: number;
      accuracyDifference: number;
    };
  };
}

export class LocationDebugger {
  private static instance: LocationDebugger;
  private googleMapsLoaded = false;

  private constructor() {
    this.checkGoogleMapsLoaded();
  }

  public static getInstance(): LocationDebugger {
    if (!LocationDebugger.instance) {
      LocationDebugger.instance = new LocationDebugger();
    }
    return LocationDebugger.instance;
  }

  private checkGoogleMapsLoaded(): void {
    if (typeof window !== 'undefined' && window.google && window.google.maps) {
      this.googleMapsLoaded = true;
    } else {
      // Check periodically if Google Maps is loaded
      const checkInterval = setInterval(() => {
        if (typeof window !== 'undefined' && window.google && window.google.maps) {
          this.googleMapsLoaded = true;
          clearInterval(checkInterval);
        }
      }, 1000);
    }
  }

  /**
   * Get location using browser's geolocation API
   */
  private async getBrowserLocation(): Promise<{
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: number;
  }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
          });
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 0
        }
      );
    });
  }

  /**
   * Get location using Google Maps JavaScript API
   */
  private async getGoogleMapsLocation(): Promise<{
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: number;
  }> {
    return new Promise((resolve, reject) => {
      if (!this.googleMapsLoaded) {
        reject(new Error('Google Maps API not loaded'));
        return;
      }

      // First try to get current position using browser API
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          try {
            // Use Google Maps Geocoding to get more accurate location
            const geocoder = new window.google.maps.Geocoder();
            const latlng = new window.google.maps.LatLng(lat, lng);
            
            geocoder.geocode({ location: latlng }, (results, status) => {
              if (status === 'OK' && results && results[0]) {
                const result = results[0];
                const location = result.geometry.location;
                
                resolve({
                  lat: location.lat(),
                  lng: location.lng(),
                  accuracy: position.coords.accuracy,
                  timestamp: position.timestamp
                });
              } else {
                // Geocoding failed - use browser location
                resolve({
                  lat: position.coords.latitude,
                  lng: position.coords.longitude,
                  accuracy: position.coords.accuracy,
                  timestamp: position.timestamp
                });
              }
            });
          } catch (error) {
            // Fallback to browser location
            resolve({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp
            });
          }
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 0
        }
      );
    });
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c * 1000; // Return distance in meters
  }

  /**
   * Debug location detection by comparing browser vs Google Maps
   */
  public async debugLocation(): Promise<LocationDebugResult> {
    const result: LocationDebugResult = {
      success: false,
      method: 'browser',
      details: {}
    };

    try {
      // Get browser location
      const browserLocation = await this.getBrowserLocation();
      result.details.browserLocation = browserLocation;

      // Get Google Maps location if available
      if (this.googleMapsLoaded) {
        try {
          const googleMapsLocation = await this.getGoogleMapsLocation();
          result.details.googleMapsLocation = googleMapsLocation;

          // Compare locations
          const distance = this.calculateDistance(
            browserLocation.lat, browserLocation.lng,
            googleMapsLocation.lat, googleMapsLocation.lng
          );
          
          result.details.comparison = {
            distance,
            accuracyDifference: Math.abs(browserLocation.accuracy - googleMapsLocation.accuracy)
          };

          // Use Google Maps location if it's more accurate
          if (googleMapsLocation.accuracy < browserLocation.accuracy) {
            result.method = 'google_maps';
            result.coordinates = {
              lat: googleMapsLocation.lat,
              lng: googleMapsLocation.lng
            };
            result.accuracy = googleMapsLocation.accuracy;
          } else {
            result.coordinates = {
              lat: browserLocation.lat,
              lng: browserLocation.lng
            };
            result.accuracy = browserLocation.accuracy;
          }
        } catch (googleError) {
          result.coordinates = {
            lat: browserLocation.lat,
            lng: browserLocation.lng
          };
          result.accuracy = browserLocation.accuracy;
        }
      } else {
        result.coordinates = {
          lat: browserLocation.lat,
          lng: browserLocation.lng
        };
        result.accuracy = browserLocation.accuracy;
      }

      result.success = true;

    } catch (error) {
      result.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return result;
  }

  /**
   * Get the most accurate location available
   */
  public async getAccurateLocation(): Promise<{
    lat: number;
    lng: number;
    accuracy: number;
    method: 'browser' | 'google_maps';
  }> {
    const debugResult = await this.debugLocation();
    
    if (!debugResult.success || !debugResult.coordinates) {
      throw new Error(debugResult.error || 'Failed to get location');
    }

    return {
      lat: debugResult.coordinates.lat,
      lng: debugResult.coordinates.lng,
      accuracy: debugResult.accuracy || 0,
      method: debugResult.method
    };
  }
}

// Export singleton instance
export const locationDebugger = LocationDebugger.getInstance();
