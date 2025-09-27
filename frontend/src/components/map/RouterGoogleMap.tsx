import React, { useEffect, useRef } from 'react';
import { useRouterMapStore } from '../../stores/routerMapStore';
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
  const {
    mapController,
    isInitialized,
    initializeController,
    initializeMap,
    addMarker,
    clearMarkers,
    calculateRouteForEvents
  } = useRouterMapStore();

  // Initialize map when component mounts
  useEffect(() => {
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
        
        initializeMap(mapRef.current, mapOptions)
          .then(() => {
            if (onMapReady && mapController) {
              onMapReady(mapController);
            }
          })
          .catch(error => {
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

  return (
    <div
      ref={mapRef}
      className={className}
      style={style}
    />
  );
};

export default RouterGoogleMap;
