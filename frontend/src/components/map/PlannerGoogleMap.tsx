import React, { useEffect, useRef } from 'react';
import { usePlannerMapStore } from '../../stores/plannerMapStore';
import type { MapMarker } from '../../controllers/MapController';

export interface PlannerGoogleMapProps {
  className?: string;
  style?: React.CSSProperties;
  markers: MapMarker[];
  showRoute: boolean;
  onMapReady?: (mapController: any) => void;
  onMarkerClick?: (markerId: string) => void;
  mapOptions?: any;
}

export const PlannerGoogleMap: React.FC<PlannerGoogleMapProps> = ({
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
  } = usePlannerMapStore();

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
          console.log('Planner map: Reinitializing for new container');
        }
        
        initializeMap(mapRef.current, mapOptions)
          .then(() => {
            if (onMapReady && mapController) {
              onMapReady(mapController);
            }
          })
          .catch((error: any) => {
            console.error('Failed to initialize planner map:', error);
          });
      } else if (onMapReady && mapController) {
        // Map is already initialized for this container, just call the callback
        onMapReady(mapController);
      }
    }
  }, [initializeController, initializeMap, isInitialized, mapController, mapOptions, onMapReady]);

  // Listen for custom route events from chat
  useEffect(() => {
    const handleShowRoute = (event: CustomEvent) => {
      console.log('🗺️ PlannerGoogleMap: Received showRoute event:', event.detail);
      
      if (mapController && event.detail.waypoints) {
        // Clear existing markers and routes
        clearMarkers();
        
        // Add user location marker
        if (event.detail.userLocation) {
          addMarker({
            id: 'user_location',
            position: event.detail.userLocation,
            title: 'Your Location',
            icon: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="8" fill="#3B82F6" stroke="white" stroke-width="2"/>
                <circle cx="12" cy="12" r="3" fill="white"/>
              </svg>
            `)
          });
        }
        
        // Add destination marker
        if (event.detail.destination) {
          addMarker({
            id: 'destination',
            position: event.detail.destination,
            title: 'Destination',
            icon: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#EF4444"/>
              </svg>
            `)
          });
        }
        
        // Calculate and display route
        calculateRouteForEvents(event.detail.waypoints);
      }
    };

    // Listen for route recommendation display on map
    const handleShowRouteOnMap = (event: CustomEvent) => {
      console.log('🗺️ PlannerGoogleMap: Received showRouteOnMap event:', event.detail);
      
      if (mapController && event.detail) {
        const { startCoordinates, endCoordinates, waypoints, routeType, recommendation } = event.detail;
        
        // Clear existing markers and routes
        clearMarkers();
        
        // Add start location marker
        if (startCoordinates) {
          addMarker({
            id: 'route-start',
            position: startCoordinates,
            title: 'Start Location',
            icon: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="8" fill="#3B82F6" stroke="white" stroke-width="2"/>
                <circle cx="12" cy="12" r="3" fill="white"/>
              </svg>
            `)
          });
        }
        
        // Add end location marker
        if (endCoordinates) {
          addMarker({
            id: 'route-end',
            position: endCoordinates,
            title: 'Destination',
            icon: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#EF4444"/>
              </svg>
            `)
          });
        }
        
        // Display route on map using Google Maps Directions Service
        if (startCoordinates && endCoordinates) {
          displayRouteOnMap(startCoordinates, endCoordinates, routeType);
        }
      }
    };

    window.addEventListener('showRoute', handleShowRoute as EventListener);
    window.addEventListener('showRouteOnMap', handleShowRouteOnMap as EventListener);
    
    // Center map on a specific coordinate (e.g., Navigate button action)
    const handleCenterMapOn = (event: CustomEvent) => {
      if (!mapController) return;
      const mapInstance = mapController.getMapInstance();
      if (!mapInstance) return;
      const { position, zoom } = event.detail || {};
      if (position?.lat != null && position?.lng != null) {
        mapInstance.setCenter(position);
        if (zoom) {
          mapInstance.setZoom(zoom);
        }
      }
    };
    window.addEventListener('centerMapOn', handleCenterMapOn as EventListener);
    
    return () => {
      window.removeEventListener('showRoute', handleShowRoute as EventListener);
      window.removeEventListener('showRouteOnMap', handleShowRouteOnMap as EventListener);
      window.removeEventListener('centerMapOn', handleCenterMapOn as EventListener);
    };
  }, [mapController, clearMarkers, addMarker, calculateRouteForEvents]);

  // Function to display route on map using Google Maps Directions Service
  const displayRouteOnMap = (start: { lat: number; lng: number }, end: { lat: number; lng: number }, routeType: string) => {
    if (!mapController || !window.google) return;

    const directionsService = new window.google.maps.DirectionsService();
    const directionsRenderer = new window.google.maps.DirectionsRenderer({
      suppressMarkers: true, // We'll use our own markers
      polylineOptions: {
        strokeColor: routeType === 'transit' ? '#4285F4' : routeType === 'driving' ? '#34A853' : '#FF6D01',
        strokeWeight: 4,
        strokeOpacity: 0.8
      }
    });

    // Set the map for the directions renderer
    const mapInstance = mapController.getMapInstance();
    if (!mapInstance) return;
    directionsRenderer.setMap(mapInstance);

    // Map route type to Google Maps travel mode
    const travelMode = routeType === 'transit' ? window.google.maps.TravelMode.TRANSIT :
                      routeType === 'driving' ? window.google.maps.TravelMode.DRIVING :
                      window.google.maps.TravelMode.WALKING;

    const request = {
      origin: start,
      destination: end,
      travelMode: travelMode,
      transitOptions: routeType === 'transit' ? {
        modes: [window.google.maps.TransitMode.BUS, window.google.maps.TransitMode.RAIL],
        routingPreference: window.google.maps.TransitRoutePreference.LESS_WALKING
      } : undefined
    };

    directionsService.route(request, (result, status) => {
      if (status === window.google.maps.DirectionsStatus.OK && result) {
        directionsRenderer.setDirections(result);
        
        // Fit map to show the entire route
        const bounds = new window.google.maps.LatLngBounds();
        result.routes[0].legs.forEach(leg => {
          bounds.extend(leg.start_location);
          bounds.extend(leg.end_location);
        });
        mapInstance?.fitBounds(bounds);
      } else {
        console.error('Directions request failed due to:', status);
      }
    });
  };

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

export default PlannerGoogleMap;
