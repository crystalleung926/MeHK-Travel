import { useEffect, useRef, useState } from 'react';
import { MapController } from '../controllers/MapController';
import type { MapControllerOptions, MapMarker, MapCoordinates } from '../controllers/MapController';

export interface UseMapControllerOptions extends MapControllerOptions {
  apiKey?: string;
}

export interface UseMapControllerReturn {
  mapController: MapController | null;
  isInitialized: boolean;
  initializeMap: (container: HTMLElement) => Promise<void>;
  setCenterAndZoom: (center: MapCoordinates, zoom: number) => void;
  addMarker: (markerData: MapMarker) => google.maps.Marker | null;
  removeMarker: (markerId: string) => void;
  clearMarkers: () => void;
  updateMarkerIcon: (markerId: string, icon: google.maps.Symbol | string) => void;
  fitBounds: (coordinates: MapCoordinates[]) => void;
  addPreviewMarker: (position: MapCoordinates, title?: string) => google.maps.Marker | null;
  removePreviewMarker: () => void;
  calculateRoute: (waypoints: MapCoordinates[]) => Promise<void>;
  clearRoute: () => void;
  calculateRouteForEvents: (events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>) => Promise<void>;
  destroy: () => void;
}

export const useMapController = (options: UseMapControllerOptions): UseMapControllerReturn => {
  const [mapController, setMapController] = useState<MapController | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const containerRef = useRef<HTMLElement | null>(null);

  // Initialize map controller
  useEffect(() => {
    try {
      const controller = new MapController(options.apiKey || import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
      setMapController(controller);
    } catch (error) {
      console.error('Failed to create map controller:', error);
    }

    return () => {
      if (mapController) {
        mapController.destroy();
      }
    };
  }, [options.apiKey]);

  const initializeMap = async (container: HTMLElement): Promise<void> => {
    if (!mapController) {
      throw new Error('Map controller not initialized');
    }

    try {
      await mapController.initializeMap(container, options);
      setIsInitialized(true);
      containerRef.current = container;
    } catch (error) {
      console.error('Failed to initialize map:', error);
      throw error;
    }
  };

  const setCenterAndZoom = (center: MapCoordinates, zoom: number): void => {
    if (mapController) {
      mapController.setCenterAndZoom(center, zoom);
    }
  };

  const addMarker = (markerData: MapMarker): google.maps.Marker | null => {
    if (!mapController) return null;
    return mapController.addMarker(markerData);
  };

  const removeMarker = (markerId: string): void => {
    if (mapController) {
      mapController.removeMarker(markerId);
    }
  };

  const clearMarkers = (): void => {
    if (mapController) {
      mapController.clearMarkers();
    }
  };

  const updateMarkerIcon = (markerId: string, icon: google.maps.Symbol | string): void => {
    if (mapController) {
      mapController.updateMarkerIcon(markerId, icon);
    }
  };

  const fitBounds = (coordinates: MapCoordinates[]): void => {
    if (mapController) {
      mapController.fitBounds(coordinates);
    }
  };

  const addPreviewMarker = (position: MapCoordinates, title?: string): google.maps.Marker | null => {
    if (!mapController) return null;
    return mapController.addPreviewMarker(position, title);
  };

  const removePreviewMarker = (): void => {
    if (mapController) {
      mapController.removePreviewMarker();
    }
  };

  const calculateRoute = async (waypoints: MapCoordinates[]): Promise<void> => {
    if (mapController) {
      await mapController.calculateRoute(waypoints);
    }
  };

  const clearRoute = (): void => {
    if (mapController) {
      mapController.clearRoute();
    }
  };

  const calculateRouteForEvents = async (events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>): Promise<void> => {
    if (mapController) {
      await mapController.calculateRouteForEvents(events);
    }
  };

  const destroy = (): void => {
    if (mapController) {
      mapController.destroy();
      setIsInitialized(false);
      setMapController(null);
    }
  };

  return {
    mapController,
    isInitialized,
    initializeMap,
    setCenterAndZoom,
    addMarker,
    removeMarker,
    clearMarkers,
    updateMarkerIcon,
    fitBounds,
    addPreviewMarker,
    removePreviewMarker,
    calculateRoute,
    clearRoute,
    calculateRouteForEvents,
    destroy
  };
};

export default useMapController;
