import React, { useEffect, useState, useMemo } from 'react';
import { RouterGoogleMap } from '../components/map/RouterGoogleMap';
import { useRouterMapStore } from '../stores/routerMapStore';
import { useAIRouterStore } from '../stores/aiRouterStore';
import { 
  VoiceRecordingButton, 
  RecordingIndicator,
  NavigationToasts
} from '../components/aiRouter';
import LanguageSelector from '../components/aiRouter/LanguageSelector';
import PermissionDialog from '../components/common/PermissionDialog';
import { usePermissionsStore } from '../stores/permissionsStore';
import { checkPermissionStatus } from '../utils/permissionUtils';
import MessageDrawer from '../components/aiRouter/MessageDrawer';
import { MessageSquare, Navigation, Crosshair } from 'lucide-react';

const AIRouterPage: React.FC = () => {
  // Stores
  const { calculateRoute, hasActiveRoute, centerToCurrentLocation } = useRouterMapStore();
  const {
    currentLocation,
    selectedLanguage,
    isRealTimeTrackingEnabled,
    initializeVoiceRecognition,
    getCurrentLocation,
    startLocationTracking,
    enableRealTimeTracking,
    disableRealTimeTracking,
    cleanup,
    setLanguage
  } = useAIRouterStore();
  const {
    isDialogOpen,
    dialogPermission,
    openDialog,
    approve,
    cancel,
  } = usePermissionsStore();
  const [showInitialPrompted, setShowInitialPrompted] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCentering, setIsCentering] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [hasUnreadMessage, setHasUnreadMessage] = useState(false);
  
  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Check if there's content in the drawer to show notification indicator
  const {
    transcript,
    aiResponse,
    isProcessing,
    suggestedPlaces,
    suggestedRoutes
  } = useAIRouterStore();
  
  const hasContent = useMemo(() => {
    return transcript || aiResponse || isProcessing || 
           (suggestedPlaces && suggestedPlaces.length > 0) || 
           (suggestedRoutes && suggestedRoutes.length > 0);
  }, [transcript, aiResponse, isProcessing, suggestedPlaces, suggestedRoutes]);
  
  // Only auto-open drawer for places/routes, not for all content
  const hasPlacesOrRoutes = useMemo(() => {
    return (suggestedPlaces && suggestedPlaces.length > 0) || 
           (suggestedRoutes && suggestedRoutes.length > 0);
  }, [suggestedPlaces, suggestedRoutes]);
  
  // Track unread messages
  useEffect(() => {
    if (hasContent && !isDrawerOpen) {
      setHasUnreadMessage(true);
    } else if (isDrawerOpen) {
      setHasUnreadMessage(false);
    }
  }, [hasContent, isDrawerOpen]);
  
  // Auto-open drawer when there are place/route cards
  useEffect(() => {
    if (hasPlacesOrRoutes && !isDrawerOpen) {
      // Auto-open after a short delay to let the user see the notification
      const timer = setTimeout(() => {
        setIsDrawerOpen(true);
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [hasPlacesOrRoutes, isDrawerOpen]);
  
  // Initialize on mount
  useEffect(() => {
    // Initialize voice recognition
    initializeVoiceRecognition();
    
    // Start location tracking
    startLocationTracking();
    
    // Cleanup on unmount
    return () => {
      cleanup();
    };
  }, [initializeVoiceRecognition, startLocationTracking, cleanup]);

  // Show initial permission dialog(s) once on first load
  useEffect(() => {
    if (showInitialPrompted) return;
    (async () => {
      const mic = await checkPermissionStatus('microphone');
      const geo = await checkPermissionStatus('geolocation');
      if (mic.state === 'granted' && geo.state === 'granted') {
        // Both granted, get location now
        await getCurrentLocation();
        setShowInitialPrompted(true);
        return;
      }
      // Ask user with a single dialog; approval will request mic then we fetch location
      openDialog('microphone', { pending: null, title: 'Enable microphone and location for AI routing' });
      setShowInitialPrompted(true);
    })();
  }, [openDialog, showInitialPrompted, getCurrentLocation]);

  // Approve handler for initial dialog: request mic, then center to current location
  const handleApprove = async () => {
    const ok = await approve();
    // Regardless of mic result, try to get location to center map
    try {
      await getCurrentLocation();
    } catch (e) {
      console.warn('Could not get current location after approval:', e);
    }
    return ok;
  };
  
  
  // Map options for full screen
  const mapOptions = {
    center: currentLocation || { lat: 22.2819, lng: 114.1556 }, // Default to Central, HK
    zoom: 15,
    disableDefaultUI: true,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    zoomControl: false,
    // Note: These styles will be ignored when using advanced markers with mapId
    // Map styling should be managed via Google Cloud Console for advanced markers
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
      <div className="absolute inset-0 w-full h-full">
        <RouterGoogleMap
          className="w-full h-full block"
          style={{ width: '100%', height: '100%', display: 'block' }}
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
      
      {/* Voice Controls - Bottom Center with Mobile Safe Area */}
      <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-30 md:bottom-8 flex flex-col items-center gap-4">
        <LanguageSelector 
          selectedLanguage={selectedLanguage}
          onLanguageChange={setLanguage}
        />
        <VoiceRecordingButton />
      </div>
      
      {/* GPS Tracking Toggle - Next to Voice Controls (only show when there's an active route) */}
      {hasActiveRoute() && (
        <div className="fixed bottom-20 left-1/2 transform translate-x-16 z-30 md:bottom-8 md:translate-x-20">
          <button
            onClick={() => isRealTimeTrackingEnabled ? disableRealTimeTracking() : enableRealTimeTracking()}
            className={`p-3 rounded-full shadow-lg transition-all duration-300 ${
              isRealTimeTrackingEnabled
                ? 'bg-green-500 text-white hover:bg-green-600'
                : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            }`}
            title={isRealTimeTrackingEnabled ? 'Disable real-time GPS tracking' : 'Enable real-time GPS tracking for walking'}
          >
            <Navigation className="w-6 h-6" />
            {isRealTimeTrackingEnabled && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse" />
            )}
          </button>
        </div>
      )}
      
      {/* Center to Location Button - Left of Voice Button */}
      <div className="fixed bottom-32 left-1/2 transform -translate-x-24 z-30 md:bottom-20 md:-translate-x-28">
        <button
          onClick={async () => {
            try {
              setIsCentering(true);
              await centerToCurrentLocation();
            } catch (error) {
              console.error('Failed to center to current location:', error);
            } finally {
              setIsCentering(false);
            }
          }}
          disabled={isCentering}
          className={`p-3 rounded-full shadow-lg border border-gray-200 transition-all duration-300 hover:scale-105 ${
            isCentering 
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
          title="Center map to my current location"
        >
          <Crosshair className={`w-6 h-6 ${isCentering ? 'animate-spin' : ''}`} />
        </button>
      </div>
      
      {/* Recording Status - Center Top */}
      <RecordingIndicator className="fixed top-8 left-1/2 transform -translate-x-1/2 z-20" />
      
      {/* Message Drawer Toggle Button - Mobile Only */}
      {hasContent && isMobile && (
        <div className="fixed left-4 top-1/2 transform -translate-y-1/2 z-30">
          <button
            onClick={() => setIsDrawerOpen(!isDrawerOpen)}
            className={`p-3 rounded-full shadow-lg transition-all duration-300 ${
              isDrawerOpen 
                ? 'bg-gray-200 text-gray-600' 
                : 'bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600'
            } ${hasUnreadMessage ? 'animate-bounce' : ''}`}
          >
            <MessageSquare className="w-6 h-6" />
            {hasUnreadMessage && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
            )}
          </button>
        </div>
      )}
      
      {/* Message Drawer */}
      <MessageDrawer defaultOpen={isDrawerOpen} key={isDrawerOpen ? 'open' : 'closed'} />

      {/* Floating Navigation Toasts - bottom-left above nav bar */}
      <NavigationToasts durationMs={5000} />

      {/* Permission Dialog */}
      <PermissionDialog
        open={isDialogOpen}
        permission={dialogPermission || 'microphone'}
        onApprove={handleApprove}
        onCancel={cancel}
      />
    </div>
  );
};

export default AIRouterPage;
