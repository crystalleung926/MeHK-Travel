import React, { useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { requestLocationPermission } from '../../utils/locationUtils';

interface HumanIntervention {
  type: string;
  message?: string;
  destination?: { lat: number; lng: number };
  context?: {
    instructions?: string[];
  };
}

interface HumanInterventionCardProps {
  intervention: HumanIntervention;
  locationPermissionGranted: boolean | null;
  onLocationPermissionResponse: (granted: boolean) => void;
}

const HumanInterventionCard: React.FC<HumanInterventionCardProps> = ({
  intervention,
  locationPermissionGranted,
  onLocationPermissionResponse
}) => {
  const { t } = useTranslation();
  
  // Debug logging
  console.log('🔍 HumanInterventionCard: Received props:', {
    intervention,
    locationPermissionGranted,
    hasOnLocationPermissionResponse: !!onLocationPermissionResponse
  });

  // Handle location permission request
  const handleLocationRequest = useCallback(async () => {
    console.log('🔍 HumanInterventionCard: Requesting location permission from browser');
    
    try {
      const result = await requestLocationPermission();
      console.log('🔍 HumanInterventionCard: Location permission result:', result);
      onLocationPermissionResponse(result.granted);
    } catch (error) {
      console.error('🔍 HumanInterventionCard: Location permission error:', error);
      onLocationPermissionResponse(false);
    }
  }, [onLocationPermissionResponse]);

  // Removed automatic location request - let users click manually

  // Always show the intervention card for location permission
  // Let users manually trigger the location request

  const getCardContent = () => {
    if (intervention.type === 'location_permission') {
      return {
        title: locationPermissionGranted === false ? 'Location Access Denied' : 'Get Directions',
        message: locationPermissionGranted === false 
          ? 'Location access was previously denied. Please enable location services in your browser settings to get route directions.'
          : intervention.message || 'I need your current location to calculate the route. Click the button below to get directions.',
        showInstructions: locationPermissionGranted !== false,
        showAllowButton: true, // Show button for user to click
        denyButtonText: locationPermissionGranted === false ? 'Continue Without Location' : 'Cancel'
      };
    }

    // Default for other intervention types
    return {
      title: 'Action Required',
      message: intervention.message || 'I need your input to continue.',
      showInstructions: true,
      showAllowButton: true,
      denyButtonText: 'Cancel'
    };
  };

  const content = getCardContent();

  return (
    <div className="px-4 pb-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm">
                {intervention.type === 'location_permission' ? '📍' : '⚠️'}
              </span>
            </div>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-medium text-blue-900 mb-2">
              {content.title}
            </h3>
            <p className="text-sm text-blue-800 mb-3">
              {content.message}
            </p>
            
            {content.showInstructions && (
              <div className="mb-3">
                <p className="text-xs font-medium text-blue-700 mb-1">Instructions:</p>
                <ul className="text-xs text-blue-600 space-y-1">
                  <li className="flex items-start space-x-1">
                    <span className="text-blue-400">•</span>
                    <span>Click "Request Location Access" to trigger the browser's location permission dialog</span>
                  </li>
                  <li className="flex items-start space-x-1">
                    <span className="text-blue-400">•</span>
                    <span>Allow location access when prompted by your browser</span>
                  </li>
                  <li className="flex items-start space-x-1">
                    <span className="text-blue-400">•</span>
                    <span>Make sure location services are enabled on your device</span>
                  </li>
                  {intervention.context?.instructions?.map((instruction: string, index: number) => (
                    <li key={index} className="flex items-start space-x-1">
                      <span className="text-blue-400">•</span>
                      <span>{instruction}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            <div className="flex space-x-2">
              {content.showAllowButton && (
                <button
                  onClick={intervention.type === 'location_permission' ? handleLocationRequest : () => onLocationPermissionResponse(true)}
                  className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
                >
                  {intervention.type === 'location_permission' ? 'Get Directions' : 'Confirm'}
                </button>
              )}
              <button
                onClick={() => onLocationPermissionResponse(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-400 transition-colors"
              >
                {content.denyButtonText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HumanInterventionCard;
