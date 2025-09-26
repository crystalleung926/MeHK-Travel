/**
 * Location utilities for handling geolocation requests and permissions
 */

export interface LocationResult {
  granted: boolean;
  location?: {
    lat: number;
    lng: number;
  };
  error?: string;
}

export interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

/**
 * Request location permission from the browser
 * @param options - Geolocation options
 * @returns Promise with location result
 */
export const requestLocationPermission = async (
  options: GeolocationOptions = {}
): Promise<LocationResult> => {
  const {
    enableHighAccuracy = true,
    timeout = 10000,
    maximumAge = 300000 // 5 minutes
  } = options;

  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ 
        granted: false, 
        error: 'Geolocation is not supported by this browser' 
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          granted: true,
          location: {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          }
        });
      },
      (error) => {
        let errorMessage = 'Location access denied';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
        }
        resolve({ granted: false, error: errorMessage });
      },
      {
        enableHighAccuracy,
        timeout,
        maximumAge
      }
    );
  });
};

/**
 * Check if geolocation is supported by the browser
 * @returns boolean indicating if geolocation is supported
 */
export const isGeolocationSupported = (): boolean => {
  return 'geolocation' in navigator;
};

/**
 * Check if location permission is already granted
 * @returns Promise<boolean> indicating if permission is granted
 */
export const checkLocationPermission = async (): Promise<boolean> => {
  if (!navigator.geolocation) {
    return false;
  }

  return new Promise((resolve) => {
    // Try to get current position with a very short timeout
    // If it succeeds, permission is granted
    navigator.geolocation.getCurrentPosition(
      () => resolve(true),
      (error) => {
        // If permission is denied, we know the user has been asked before
        if (error.code === error.PERMISSION_DENIED) {
          resolve(false);
        } else {
          // Other errors might mean permission is granted but location unavailable
          resolve(true);
        }
      },
      {
        timeout: 1000,
        maximumAge: 60000, // 1 minute
        enableHighAccuracy: false
      }
    );
  });
};

/**
 * Get the current location with retry mechanism
 * @param maxRetries - Maximum number of retry attempts
 * @param retryDelay - Delay between retries in milliseconds
 * @returns Promise with location result
 */
export const getCurrentLocationWithRetry = async (
  maxRetries: number = 3,
  retryDelay: number = 1000
): Promise<LocationResult> => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const result = await requestLocationPermission();
    
    if (result.granted) {
      return result;
    }
    
    // If not the last attempt, wait before retrying
    if (attempt < maxRetries) {
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
  
  return {
    granted: false,
    error: 'Failed to get location after multiple attempts'
  };
};

/**
 * Format location coordinates for display
 * @param lat - Latitude
 * @param lng - Longitude
 * @param precision - Number of decimal places
 * @returns Formatted coordinate string
 */
export const formatCoordinates = (
  lat: number, 
  lng: number, 
  precision: number = 4
): string => {
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
};

/**
 * Calculate distance between two coordinates (in kilometers)
 * @param coord1 - First coordinate
 * @param coord2 - Second coordinate
 * @returns Distance in kilometers
 */
export const calculateDistance = (
  coord1: { lat: number; lng: number },
  coord2: { lat: number; lng: number }
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (coord2.lat - coord1.lat) * Math.PI / 180;
  const dLng = (coord2.lng - coord1.lng) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(coord1.lat * Math.PI / 180) * Math.cos(coord2.lat * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};
