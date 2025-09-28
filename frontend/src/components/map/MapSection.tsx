import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { PlannerGoogleMap } from './PlannerGoogleMap';
import { MapSearch } from './MapSearch';
import { MapHeader } from './MapHeader';
import { EventListOverlay } from '../event/EventListOverlay';
import { MapController } from '../../controllers/MapController';
import type { MapMarker } from '../../controllers/MapController';
import type { SearchResult } from '../../services/mapSearchService';
import { useScheduleStore } from '../../stores/scheduleStore';

// Import PlannedEvent from scheduleStore
import type { PlannedEvent } from '../../stores/scheduleStore';

interface MapSectionProps {
  isMinimized?: boolean;
  className?: string;
  isMobile?: boolean;
}

// Convert events to map markers - pure utility function
const convertEventsToMarkers = (events: PlannedEvent[], selectedEventId: string | null): MapMarker[] => {
  return events
    .filter(event => event.coordinates)
    .map(event => ({
      id: event.id,
      position: {
        lat: event.coordinates!.y, // y = latitude
        lng: event.coordinates!.x  // x = longitude
      },
      title: event.title || event.name,
      label: event.sequenceNumber?.toString() || '',
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 20,
        fillColor: selectedEventId === event.id ? '#3B82F6' : '#EF4444',
        fillOpacity: 1,
        strokeColor: 'white',
        strokeWeight: 2
      },
      infoWindow: {
        content: `
          <div class="text-center p-2">
            <div class="font-bold text-lg">${event.title || event.name}</div>
            <div class="text-sm text-gray-600 mt-1">${event.location}</div>
            <div class="text-xs text-gray-500 mt-1">
              Stop #${event.sequenceNumber}
            </div>
          </div>
        `
      }
    }));
};

const MapSection: React.FC<MapSectionProps> = ({ 
  className = "",
  isMobile = false,
}) => {
  // Get schedule state from scheduleStore
  const {
    getEventsForCurrentDay,
    handleAddEventFromMap
  } = useScheduleStore();

  // Get events for current day
  const events = getEventsForCurrentDay();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showRoute, setShowRoute] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [hoveredResult, setHoveredResult] = useState<SearchResult | null>(null);
  const mapControllerRef = useRef<MapController | null>(null);

  // Filter events with coordinates and sort by sequence number - memoized
  const eventsWithCoordinates = useMemo(() => {
    return events
      .filter(event => event.coordinates && event.sequenceNumber)
      .sort((a, b) => (a.sequenceNumber || 0) - (b.sequenceNumber || 0));
  }, [events]);

  // Get map center based on events - memoized
  const mapCenter = useMemo((): { lat: number; lng: number } => {
    if (selectedEventId) {
      const selectedEvent = eventsWithCoordinates.find(event => event.id === selectedEventId);
      if (selectedEvent) {
        return { lat: selectedEvent.coordinates!.y, lng: selectedEvent.coordinates!.x };
      }
    }
    
    if (eventsWithCoordinates.length > 0) {
      const firstEvent = eventsWithCoordinates[0];
      return { lat: firstEvent.coordinates!.y, lng: firstEvent.coordinates!.x };
    }
    
    // Default to Hong Kong
    return { lat: 22.3193, lng: 114.1694 };
  }, [selectedEventId, eventsWithCoordinates]);

  const mapZoom = useMemo(() => selectedEventId ? 15 : 13, [selectedEventId]);

  // Convert events to markers - memoized
  const markers = useMemo(() => 
    convertEventsToMarkers(eventsWithCoordinates, selectedEventId),
    [eventsWithCoordinates, selectedEventId]
  );

  // Calculate showRoute - memoized
  const shouldShowRoute = useMemo(() => 
    showRoute && eventsWithCoordinates.length >= 2, 
    [showRoute, eventsWithCoordinates.length]
  );

  // Memoize callback functions to prevent re-renders
  const handleMapReady = useCallback((controller: any) => {
    mapControllerRef.current = controller;
  }, []);

  const handleMarkerClick = useCallback((markerId: string) => {
    setSelectedEventId(markerId);
  }, []);

  // Memoize map options to prevent re-renders
  const mapOptions = useMemo(() => ({
    center: mapCenter,
    zoom: mapZoom,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    zoomControl: !isMobile, // Show zoom controls on desktop, hide on mobile
    panControl: !isMobile,  // Show pan controls on desktop, hide on mobile
    rotateControl: !isMobile, // Show rotate controls on desktop, hide on mobile
    scaleControl: !isMobile, // Show scale controls on desktop, hide on mobile
    // Note: These styles will be ignored when using advanced markers with mapId
    // Map styling should be managed via Google Cloud Console for advanced markers
    styles: [
      {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'off' }]
      }
    ]
  }), [mapCenter, mapZoom, isMobile]);

  // Handle search result selection (only center map)
  const handleSelectResult = (result: SearchResult) => {
    // Center map on the selected location
    if (mapControllerRef.current && result.geometry?.location) {
      const lat = Number(result.geometry.location.lat);
      const lng = Number(result.geometry.location.lng);
      
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        mapControllerRef.current.setCenterAndZoom({ lat, lng }, 15);
      }
    }
    // Don't add to events - only center the map
  };

  // Handle event click to focus map on that event
  const handleEventClick = (eventId: string) => {
    setSelectedEventId(selectedEventId === eventId ? null : eventId);
    
    // Center map on the clicked event
    const event = eventsWithCoordinates.find(e => e.id === eventId);
    if (event && event.coordinates && mapControllerRef.current) {
      const lat = Number(event.coordinates.y); // y = latitude
      const lng = Number(event.coordinates.x); // x = longitude
      
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        mapControllerRef.current.setCenterAndZoom({ lat, lng }, 15);
      }
    }
  };

  // Handle hover over search results
  useEffect(() => {
    if (mapControllerRef.current && hoveredResult?.geometry?.location) {
      const lat = Number(hoveredResult.geometry.location.lat);
      const lng = Number(hoveredResult.geometry.location.lng);
      
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        mapControllerRef.current.setCenterAndZoom({ lat, lng }, 15);
      }
    }
  }, [hoveredResult]);
  return (
    <div className={`bg-white/90 backdrop-blur-md flex flex-col ${isMobile ? '' : 'rounded-xl shadow-xl border border-pink-100'} ${className}`}>
      {/* Map Header */}
      <MapHeader
        onToggleSearch={() => setIsSearchOpen(!isSearchOpen)}
        showRoute={showRoute}
        onToggleRoute={() => setShowRoute(!showRoute)}
      />
      
      {/* Search Component */}
      {isSearchOpen && (
        <div className="px-4 pb-4 pt-2">
          <MapSearch
            isOpen={isSearchOpen}
            onToggle={() => setIsSearchOpen(!isSearchOpen)}
            onSelectResult={handleSelectResult}
            onHoverResult={setHoveredResult}
            onAddEvent={handleAddEventFromMap}
          />
        </div>
      )}

      {/* Map Content */}
      <div className={`flex-1 ${isMobile ? '' : 'p-4'}`}>
        <div className={`h-full relative overflow-hidden ${isMobile ? '' : 'bg-gray-100 rounded-lg'}`}>
          {/* Event List Overlay */}
          <EventListOverlay
            events={eventsWithCoordinates}
            selectedEventId={selectedEventId}
            onEventClick={handleEventClick}
          />

          {/* Google Map */}
          <PlannerGoogleMap
            markers={markers}
            showRoute={shouldShowRoute}
            onMapReady={handleMapReady}
            onMarkerClick={handleMarkerClick}
            mapOptions={mapOptions}
          />
        </div>
      </div>
    </div>
  );
};

export default MapSection;
