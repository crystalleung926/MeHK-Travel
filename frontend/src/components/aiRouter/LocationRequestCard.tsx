import React from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
// Location request card component
import { useAIRouterStore } from '../../stores/aiRouterStore';
import { usePermissionsStore } from '../../stores/permissionsStore';

const LocationRequestCard: React.FC = () => {
  const { getCurrentLocation } = useAIRouterStore();
  const { openDialog } = usePermissionsStore();

  const handleShareLocation = async () => {
    // This will trigger the permission dialog if not already granted
    const status = await navigator.permissions.query({ name: 'geolocation' });
    if (status.state === 'denied') {
      openDialog('geolocation', { pending: 'get_location', title: 'Location permission is required' });
    } else {
      getCurrentLocation(); // Attempt to get location directly
    }
  };

  return (
    <div className="border-2 border-dashed border-blue-300 rounded-lg p-4 bg-blue-50 text-blue-800 shadow-sm mt-4">
      <div className="flex items-center gap-3 mb-3">
        <MapPin className="w-6 h-6 text-blue-600" />
        <h3 className="text-base font-semibold">Share Your Location</h3>
      </div>
      <p className="text-sm mb-4">
        To help you find the nearest places and provide accurate directions, I'll need your current location.
      </p>
      <button
        onClick={handleShareLocation}
        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
      >
        <MapPin className="w-4 h-4" />
        Share My Location
      </button>
      <div className="flex items-center gap-2 mt-3 text-xs text-blue-700">
        <ShieldCheck className="w-3 h-3" />
        <span>Secure • Your location is only used for navigation assistance.</span>
      </div>
    </div>
  );
};

export default LocationRequestCard;