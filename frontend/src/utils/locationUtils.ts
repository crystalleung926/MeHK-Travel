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
  warning?: string;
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
    timeout = 30000, // Increased timeout for GPS to get a fix
    maximumAge = 0 // Don't use cached location, get fresh one
  } = options;

  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ 
        granted: false, 
        error: 'Geolocation is not supported by this browser' 
      });
      return;
    }

    console.log('📍 Requesting GPS location with high accuracy...');
    console.log('📍 Make sure GPS is enabled and you have a clear view of the sky');
    
    // Try multiple times to get GPS location
    let attempts = 0;
    const maxAttempts = 3;
    
    const tryGetLocation = () => {
      attempts++;
      console.log(`📍 GPS attempt ${attempts}/${maxAttempts}`);
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const accuracy = position.coords.accuracy;
          const isHighAccuracy = accuracy < 50; // Less than 50m is considered high accuracy GPS
          
          console.log('📍 GPS Location detected:', {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: accuracy,
            isHighAccuracy: isHighAccuracy,
            altitude: position.coords.altitude,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: new Date(position.timestamp).toISOString()
          });

          // Check if this is GPS location (high accuracy) or IP-based (low accuracy)
          if (accuracy > 500) { // More than 500m accuracy is likely IP-based
            console.warn('⚠️ Low accuracy location detected, might be IP-based');
            if (attempts < maxAttempts) {
              console.log('📍 Retrying for better GPS accuracy...');
              setTimeout(tryGetLocation, 2000); // Wait 2 seconds before retry
              return;
            }
            
            resolve({
              granted: true,
              location: {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              },
              warning: `Location accuracy is ${Math.round(accuracy)}m. This appears to be IP-based location. For accurate GPS location, please enable location services, go outside, and try again.`
            });
          } else {
            console.log('✅ High accuracy GPS location obtained!');
            resolve({
              granted: true,
              location: {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              }
            });
          }
        },
        (error) => {
          console.error(`📍 GPS attempt ${attempts} failed:`, error);
          
          if (attempts < maxAttempts) {
            console.log('📍 Retrying GPS location request...');
            setTimeout(tryGetLocation, 3000); // Wait 3 seconds before retry
            return;
          }
          
          let errorMessage = 'Location access denied';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied by user. Please enable location services in your browser settings and try again.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'GPS location unavailable. Please check if location services are enabled, go outside for better GPS signal, and try again.';
              break;
            case error.TIMEOUT:
              errorMessage = 'GPS location request timed out. Please try again and ensure you have a clear view of the sky.';
              break;
          }
          console.error('📍 All GPS attempts failed:', errorMessage);
          resolve({ granted: false, error: errorMessage });
        },
        {
          enableHighAccuracy: true, // Force GPS, not IP-based location
          timeout: timeout,
          maximumAge: 0 // Always get fresh location
        }
      );
    };
    
    tryGetLocation();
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
 * Check if location services are enabled and provide guidance
 * @returns Promise with location service status and guidance
 */
export const checkLocationServices = async (): Promise<{
  supported: boolean;
  enabled: boolean;
  guidance: string[];
}> => {
  const guidance: string[] = [];
  
  if (!isGeolocationSupported()) {
    return {
      supported: false,
      enabled: false,
      guidance: ['Geolocation is not supported by this browser. Please use a modern browser.']
    };
  }
  
  try {
    // Try to get current position with a very short timeout to check if enabled
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 1000,
        maximumAge: 60000
      });
    });
    
    return {
      supported: true,
      enabled: true,
      guidance: ['Location services are enabled and working.']
    };
  } catch (error: any) {
    if (error.code === error.PERMISSION_DENIED) {
      guidance.push('Location access is denied. Please enable location services in your browser settings.');
      guidance.push('In Chrome: Click the lock icon in the address bar → Allow location access');
      guidance.push('In Firefox: Click the shield icon → Allow location access');
      guidance.push('In Safari: Safari menu → Preferences → Websites → Location → Allow');
    } else if (error.code === error.POSITION_UNAVAILABLE) {
      guidance.push('Location services are disabled on your device.');
      guidance.push('Please enable GPS/location services in your device settings.');
      guidance.push('For better accuracy, go outside with a clear view of the sky.');
    } else {
      guidance.push('Location services are not working properly.');
      guidance.push('Please check your device settings and try again.');
    }
    
    return {
      supported: true,
      enabled: false,
      guidance
    };
  }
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
