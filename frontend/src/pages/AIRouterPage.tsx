import React, { useEffect } from 'react';
import { RouterGoogleMap } from '../components/map/RouterGoogleMap';
import { useRouterMapStore } from '../stores/routerMapStore';
import { useAIRouterStore } from '../stores/aiRouterStore';
import { 
  VoiceRecordingButton, 
  MessageDrawer, 
  RecordingIndicator 
} from '../components/aiRouter';

const AIRouterPage: React.FC = () => {
  // Stores
  const { calculateRoute } = useRouterMapStore();
  const {
    currentLocation,
    initializeVoiceRecognition,
    getCurrentLocation,
    cleanup
  } = useAIRouterStore();
  
  // Initialize on mount
  useEffect(() => {
    // Initialize voice recognition
    initializeVoiceRecognition();
    
    // Get current location
    getCurrentLocation();
    
    // Cleanup on unmount
    return () => {
      cleanup();
    };
  }, [initializeVoiceRecognition, getCurrentLocation, cleanup]);
  
  
  // Map options for full screen
  const mapOptions = {
    center: currentLocation || { lat: 22.2819, lng: 114.1556 }, // Default to Central, HK
    zoom: 15,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
    zoomControl: true,
    styles: [
      {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'simplified' }]
      }
    ]
  };
  
  return (
    <div className="h-screen w-full relative overflow-hidden">
      {/* Full-screen Map */}
      <div className="absolute inset-0">
        <RouterGoogleMap
          className="w-full h-full"
          markers={currentLocation ? [{
            id: 'user_location',
            position: currentLocation,
            title: 'Your Location',
            icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
          }] : []}
          showRoute={false}
          mapOptions={mapOptions}
        />
      </div>
      
      {/* Voice Recording Button - Bottom Center with Mobile Safe Area */}
      <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-30 md:bottom-8">
        <VoiceRecordingButton />
      </div>
      
      {/* Recording Status - Center Top */}
      <RecordingIndicator className="fixed top-8 left-1/2 transform -translate-x-1/2 z-20" />
      
      {/* Message Drawer - Left Side */}
      <MessageDrawer />
    </div>
  );
};

export default AIRouterPage;
