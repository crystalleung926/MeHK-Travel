import React, { useEffect, useRef } from 'react';
import { useMapController } from '../hooks/useMapController';
import type { UseMapControllerOptions } from '../hooks/useMapController';
import type { MapMarker } from '../controllers/MapController';

export interface GoogleMapProps extends UseMapControllerOptions {
  className?: string;
  style?: React.CSSProperties;
  markers?: MapMarker[];
  showRoute?: boolean;
  onMapReady?: (mapController: any) => void;
  onMarkerClick?: (markerId: string) => void;
}

export const GoogleMap: React.FC<GoogleMapProps> = ({
  className = '',
  style = { width: '100%', height: '100%' },
  markers = [],
  showRoute = false,
  onMapReady,
  onMarkerClick,
  ...mapOptions
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const {
    mapController,
    isInitialized,
    initializeMap,
    addMarker,
    clearMarkers,
    calculateRouteForEvents
  } = useMapController(mapOptions);

  // Initialize map when component mounts
  useEffect(() => {
    if (mapRef.current && !isInitialized) {
      initializeMap(mapRef.current)
        .then(() => {
          if (onMapReady && mapController) {
            onMapReady(mapController);
          }
        })
        .catch(error => {
          console.error('Failed to initialize map:', error);
        });
    }
  }, [initializeMap, isInitialized, onMapReady, mapController]);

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
    if (!isInitialized || !showRoute || markers.length < 2) return;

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

export default GoogleMap;
