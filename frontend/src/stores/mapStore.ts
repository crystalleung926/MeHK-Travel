import { create } from 'zustand';
import { MapController } from '../controllers/MapController';
import type { MapControllerOptions, MapMarker, MapCoordinates } from '../controllers/MapController';

interface MapState {
  // State
  mapController: MapController | null;
  isInitialized: boolean;
  container: HTMLElement | null;
  
  // Actions
  initializeController: (apiKey?: string) => void;
  initializeMap: (container: HTMLElement, options: MapControllerOptions) => Promise<void>;
  destroy: () => void;
  
  // Map operations
  setCenterAndZoom: (center: MapCoordinates, zoom: number) => void;
  addMarker: (markerData: MapMarker) => google.maps.marker.AdvancedMarkerElement | null;
  removeMarker: (markerId: string) => void;
  clearMarkers: () => void;
  updateMarkerIcon: (markerId: string, icon: google.maps.Symbol | string) => void;
  fitBounds: (coordinates: MapCoordinates[]) => void;
  addPreviewMarker: (position: MapCoordinates, title?: string) => google.maps.marker.AdvancedMarkerElement | null;
  removePreviewMarker: () => void;
  
  // Route operations
  calculateRoute: (waypoints: MapCoordinates[]) => Promise<void>;
  clearRoute: () => void;
  calculateRouteForEvents: (events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>) => Promise<void>;
  calculateRouteWithRainAvoidance: (waypoints: MapCoordinates[]) => Promise<number | void>;
  calculateAccessibleRoute: (waypoints: MapCoordinates[]) => Promise<void>;
  
  // Metro operations
  getMetroExitRecommendation: (attraction: string) => any;
  calculateMetroExitRoute: (attraction: string, userLocation: MapCoordinates) => Promise<any>;
  
  // Accessibility operations
  getNearbyAccessibilityFacilities: (position: MapCoordinates, radius?: number) => any[];
  getNearbyLuggageStorage: (position: MapCoordinates, radius?: number) => any[];
  getAccessibilityFacilitiesByType: (type: string) => any[];
  getLuggageStorageByType: (type: string) => any[];
}

export const useMapStore = create<MapState>((set, get) => ({
  // Initial state
  mapController: null,
  isInitialized: false,
  container: null,
  
  // Initialize controller
  initializeController: (apiKey?: string) => {
    const { mapController } = get();
    
    // Don't recreate if already exists
    if (mapController) {
      return;
    }
    
    try {
      const key = apiKey || import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
      
      if (!key) {
        throw new Error('Google Maps API key is required');
      }
      
      const controller = new MapController(key);
      set({ mapController: controller });
    } catch (error) {
      console.error('Failed to create map controller:', error);
    }
  },
  
  // Initialize map
  initializeMap: async (container: HTMLElement, options: MapControllerOptions) => {
    const { mapController, isInitialized } = get();
    
    if (!mapController) {
      throw new Error('Map controller not initialized');
    }
    
    if (isInitialized) {
      return;
    }
    
    try {
      await mapController.initializeMap(container, options);
      set({ isInitialized: true, container });
    } catch (error) {
      console.error('Failed to initialize map:', error);
      throw error;
    }
  },
  
  // Destroy controller
  destroy: () => {
    const { mapController } = get();
    
    if (mapController) {
      mapController.destroy();
      set({ mapController: null, isInitialized: false, container: null });
    }
  },
  
  // Map operations
  setCenterAndZoom: (center: MapCoordinates, zoom: number) => {
    const { mapController } = get();
    if (mapController) {
      mapController.setCenterAndZoom(center, zoom);
    }
  },
  
  addMarker: (markerData: MapMarker) => {
    const { mapController } = get();
    return mapController ? mapController.addMarker(markerData) : null;
  },
  
  removeMarker: (markerId: string) => {
    const { mapController } = get();
    if (mapController) {
      mapController.removeMarker(markerId);
    }
  },
  
  clearMarkers: () => {
    const { mapController } = get();
    if (mapController) {
      mapController.clearMarkers();
    }
  },
  
  updateMarkerIcon: (markerId: string, icon: google.maps.Symbol | string) => {
    const { mapController } = get();
    if (mapController) {
      mapController.updateMarkerIcon(markerId, icon);
    }
  },
  
  fitBounds: (coordinates: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      mapController.fitBounds(coordinates);
    }
  },
  
  addPreviewMarker: (position: MapCoordinates, title?: string) => {
    const { mapController } = get();
    return mapController ? mapController.addPreviewMarker(position, title) : null;
  },
  
  removePreviewMarker: () => {
    const { mapController } = get();
    if (mapController) {
      mapController.removePreviewMarker();
    }
  },
  
  // Route operations
  calculateRoute: async (waypoints: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      await mapController.calculateRoute(waypoints);
    }
  },
  
  clearRoute: () => {
    const { mapController } = get();
    if (mapController) {
      mapController.clearRoute();
    }
  },
  
  calculateRouteForEvents: async (events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>) => {
    const { mapController } = get();
    if (mapController) {
      await mapController.calculateRouteForEvents(events);
    }
  },
  
  calculateRouteWithRainAvoidance: async (waypoints: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      return await mapController.calculateRouteWithRainAvoidance(waypoints);
    }
  },
  
  calculateAccessibleRoute: async (waypoints: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      await mapController.calculateAccessibleRoute(waypoints);
    }
  },
  
  // Metro operations
  getMetroExitRecommendation: (attraction: string) => {
    const { mapController } = get();
    return mapController ? mapController.getMetroExitRecommendation(attraction) : null;
  },
  
  calculateMetroExitRoute: async (attraction: string, userLocation: MapCoordinates) => {
    const { mapController } = get();
    if (mapController) {
      return await mapController.calculateMetroExitRoute(attraction, userLocation);
    }
    return null;
  },
  
  // Accessibility operations
  getNearbyAccessibilityFacilities: (position: MapCoordinates, radius: number = 200) => {
    const { mapController } = get();
    return mapController ? mapController.getNearbyAccessibilityFacilities(position, radius) : [];
  },
  
  getNearbyLuggageStorage: (position: MapCoordinates, radius: number = 500) => {
    const { mapController } = get();
    return mapController ? mapController.getNearbyLuggageStorage(position, radius) : [];
  },
  
  getAccessibilityFacilitiesByType: (type: string) => {
    const { mapController } = get();
    return mapController ? mapController.getAccessibilityFacilitiesByType(type as any) : [];
  },
  
  getLuggageStorageByType: (type: string) => {
    const { mapController } = get();
    return mapController ? mapController.getLuggageStorageByType(type as any) : [];
  },
}));

