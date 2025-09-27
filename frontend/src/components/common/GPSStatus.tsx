import React, { useState, useEffect } from 'react';
import { checkLocationServices } from '../../utils/locationUtils';

interface GPSStatusProps {
  onLocationReady?: (location: { lat: number; lng: number }) => void;
  onError?: (error: string) => void;
}

export const GPSStatus: React.FC<GPSStatusProps> = ({ onLocationReady, onError }) => {
  const [status, setStatus] = useState<{
    supported: boolean;
    enabled: boolean;
    guidance: string[];
  } | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    checkGPSStatus();
  }, []);

  const checkGPSStatus = async () => {
    setIsChecking(true);
    try {
      const result = await checkLocationServices();
      setStatus(result);
      
      if (result.enabled && onLocationReady) {
        // Try to get current location
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0
            });
          });
          
          onLocationReady({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        } catch (error) {
          console.error('Error getting location:', error);
        }
      }
    } catch (error) {
      console.error('Error checking GPS status:', error);
      if (onError) {
        onError('Failed to check GPS status');
      }
    } finally {
      setIsChecking(false);
    }
  };

  if (isChecking) {
    return (
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span className="text-blue-600">Checking GPS status...</span>
        </div>
      </div>
    );
  }

  if (!status) {
    return null;
  }

  if (!status.supported) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-4 h-4 bg-red-500 rounded-full"></div>
          <span className="text-red-600 font-medium">GPS Not Supported</span>
        </div>
        <p className="text-red-600 text-sm">This browser doesn't support GPS location services.</p>
      </div>
    );
  }

  if (!status.enabled) {
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
          <span className="text-yellow-600 font-medium">GPS Not Enabled</span>
        </div>
        <div className="text-yellow-600 text-sm space-y-1">
          {status.guidance.map((tip, index) => (
            <p key={index}>• {tip}</p>
          ))}
        </div>
        <button
          onClick={checkGPSStatus}
          className="mt-2 px-3 py-1 bg-yellow-600 text-white text-xs rounded hover:bg-yellow-700"
        >
          Check Again
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
      <div className="flex items-center space-x-2">
        <div className="w-4 h-4 bg-green-500 rounded-full"></div>
        <span className="text-green-600 font-medium">GPS Ready</span>
      </div>
      <p className="text-green-600 text-sm">Location services are enabled and working.</p>
    </div>
  );
};

export default GPSStatus;
