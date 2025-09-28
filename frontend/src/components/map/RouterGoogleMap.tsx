import React, { useEffect, useRef } from 'react';
import { useRouterMapStore } from '../../stores/routerMapStore';
import { useAIRouterStore } from '../../stores/aiRouterStore';
import type { MapMarker } from '../../controllers/MapController';

export interface RouterGoogleMapProps {
  className?: string;
  style?: React.CSSProperties;
  markers: MapMarker[];
  showRoute: boolean;
  onMapReady?: (mapController: any) => void;
  onMarkerClick?: (markerId: string) => void;
  mapOptions?: any;
}

export const RouterGoogleMap: React.FC<RouterGoogleMapProps> = ({
  className = '',
  style = { width: '100%', height: '100%' },
  markers,
  showRoute,
  onMapReady,
  onMarkerClick,
  mapOptions
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const isInitializing = useRef(false);
  const {
    mapController,
    isInitialized,
    initializeController,
    initializeMap,
    addMarker,
    clearMarkers,
    calculateRouteForEvents
  } = useRouterMapStore();
  
  const { currentLocation, isRealTimeTrackingEnabled } = useAIRouterStore();

  // Handle page visibility changes and window resize to prevent map refresh when switching tabs
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && mapController && isInitialized) {
        // When tab becomes visible again, trigger a resize event to fix map display
        // Small delay to ensure DOM is ready
        setTimeout(() => {
          mapController.triggerResize();
          console.log('🗺️ Map resize triggered after tab visibility change');
        }, 100);
      }
    };

    const handleWindowResize = () => {
      if (mapController && isInitialized) {
        // Trigger resize when window size changes
        setTimeout(() => {
          mapController.triggerResize();
          console.log('🗺️ Map resize triggered after window resize');
        }, 100);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', handleWindowResize);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleWindowResize);
    };
  }, [mapController, isInitialized]);

  // Initialize map when component mounts
  useEffect(() => {
    // Prevent multiple simultaneous initialization attempts
    if (isInitializing.current) {
      console.log('Router map: Already initializing, skipping');
      return;
    }

    // Initialize controller first
    initializeController();
    
    if (mapRef.current && mapController) {
      // Check if map is already initialized for this container
      const currentContainer = mapController.getContainer();
      
      // If map is not initialized or container has changed, initialize it
      if (!isInitialized || currentContainer !== mapRef.current) {
        // If there's an existing map with a different container, we need to reinitialize
        if (isInitialized && currentContainer && currentContainer !== mapRef.current) {
          console.log('Router map: Reinitializing for new container');
        }
        
        isInitializing.current = true;
        initializeMap(mapRef.current, mapOptions)
          .then(() => {
            isInitializing.current = false;
            console.log('Router map initialized successfully');
            if (onMapReady && mapController) {
              onMapReady(mapController);
            }
          })
          .catch(error => {
            isInitializing.current = false;
            console.error('Failed to initialize router map:', error);
          });
      } else if (onMapReady && mapController) {
        // Map is already initialized for this container, just call the callback
        onMapReady(mapController);
      }
    }
  }, [initializeController, initializeMap, isInitialized, mapController, mapOptions, onMapReady]);

  // Update markers when markers prop changes
  useEffect(() => {
    if (!isInitialized) return;

    // Clear existing markers
    clearMarkers();

    // Add new markers
    markers.forEach(markerData => {
      addMarker({
        ...markerData,
        onClick: markerData.onClick || (() => {
          if (onMarkerClick) {
            onMarkerClick(markerData.id);
          }
        })
      });
    });
  }, [markers, isInitialized, addMarker, clearMarkers, onMarkerClick]);

  // Calculate route when markers change and showRoute is true
  useEffect(() => {
    if (!isInitialized || !showRoute || markers.length < 2) {
      return;
    }

    const eventsWithSequence = markers
      .filter(marker => marker.label) // Only markers with sequence numbers
      .map(marker => ({
        coordinates: marker.position,
        sequenceNumber: parseInt(marker.label || '0')
      }))
      .filter(event => event.sequenceNumber > 0);

    if (eventsWithSequence.length >= 2) {
      calculateRouteForEvents(eventsWithSequence);
    }
  }, [markers, showRoute, isInitialized, calculateRouteForEvents]);

  // Smoothly follow user location when real-time tracking is enabled
  useEffect(() => {
    if (mapController && isInitialized && currentLocation && isRealTimeTrackingEnabled) {
      // Get the Google Maps instance
      const googleMap = mapController.getMap();
      if (googleMap) {
        // Smoothly pan to new location (like Google Maps navigation)
        googleMap.panTo(currentLocation);
        
        // Optional: Adjust zoom for walking navigation (higher zoom for better detail)
        const currentZoom = googleMap.getZoom();
        if (currentZoom && currentZoom < 17) {
          googleMap.setZoom(17); // Good zoom level for walking
        }
        
        console.log('🗺️ Map smoothly following user to:', currentLocation);
      }
    }
  }, [currentLocation, isRealTimeTrackingEnabled, mapController, isInitialized]);

  // Trigger resize when map is initialized to ensure proper sizing
  useEffect(() => {
    if (mapController && isInitialized) {
      // Small delay to ensure DOM is fully rendered
      const timer = setTimeout(() => {
        mapController.triggerResize();
        console.log('🗺️ Map resize triggered after initialization');
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [mapController, isInitialized]);

  return (
    <div
      ref={mapRef}
      className={className}
      style={{
        ...style,
        width: '100%',
        height: '100%',
        minHeight: '100%',
        position: 'relative'
      }}
    />
  );
};

export default RouterGoogleMap;
