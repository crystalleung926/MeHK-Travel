import { create } from 'zustand';
import { MapController } from '../controllers/MapController';
import type { MapControllerOptions, MapMarker, MapCoordinates } from '../controllers/MapController';

interface RouterMapState {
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
  centerToCurrentLocation: () => Promise<void>;
  addMarker: (markerData: MapMarker) => google.maps.marker.AdvancedMarkerElement | null;
  removeMarker: (markerId: string) => void;
  clearMarkers: () => void;
  updateMarkerIcon: (markerId: string, icon: google.maps.Symbol | string) => void;
  fitBounds: (coordinates: MapCoordinates[]) => void;
  addPreviewMarker: (position: MapCoordinates, title?: string) => google.maps.marker.AdvancedMarkerElement | null;
  removePreviewMarker: () => void;
  triggerResize: () => void;
  
  // Route operations
  calculateRoute: (waypoints: MapCoordinates[]) => Promise<void>;
  clearRoute: () => void;
  hasActiveRoute: () => boolean;
  calculateRouteForEvents: (events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>) => Promise<void>;
  calculateRouteWithRainAvoidance: (waypoints: MapCoordinates[]) => Promise<number | void>;
  calculateAccessibleRoute: (waypoints: MapCoordinates[]) => Promise<void>;
  
  // Metro operations
  getMetroExitRecommendation: (attraction: string) => any;
  calculateMetroExitRoute: (attraction: string, userLocation: MapCoordinates) => Promise<any>;
  
  // Accessibility operations
  getNearbyAccessibilityFacilities: (position: MapCoordinates, radius?: number) => any[];
  getNearbyLuggageStorage: (position: MapCoordinates, radius?: number) => any[];
  getAccessibilityFacilitiesByType: (type: 'elevator' | 'escalator' | 'ramp' | 'accessible_toilet' | 'wheelchair_access') => any[];
  getLuggageStorageByType: (type: 'locker' | 'storage_service' | 'hotel_concierge') => any[];
}

export const useRouterMapStore = create<RouterMapState>((set, get) => ({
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
      console.error('Failed to create router map controller:', error);
    }
  },
  
  // Initialize map
  initializeMap: async (container: HTMLElement, options: MapControllerOptions) => {
    const { mapController, isInitialized, container: currentContainer } = get();
    
    if (!mapController) {
      throw new Error('Router map controller not initialized');
    }
    
    // If map is already initialized for the same container, don't reinitialize
    if (isInitialized && currentContainer === container) {
      return;
    }
    
    try {
      await mapController.initializeMap(container, options);
      set({ isInitialized: true, container });
    } catch (error) {
      console.error('Failed to initialize router map:', error);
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

  // Center to current location
  centerToCurrentLocation: async () => {
    const { mapController } = get();
    if (mapController) {
      return mapController.centerToCurrentLocation();
    }
    return Promise.resolve();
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

  // Trigger map resize
  triggerResize: () => {
    const { mapController } = get();
    if (mapController) {
      mapController.triggerResize();
    }
  },
  
  // Route operations
  calculateRoute: (waypoints: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      return mapController.calculateRoute(waypoints);
    }
    return Promise.resolve();
  },
  
  clearRoute: () => {
    const { mapController } = get();
    if (mapController) {
      mapController.clearRoute();
    }
  },

  // Check if there's an active route
  hasActiveRoute: () => {
    const { mapController } = get();
    return mapController ? mapController.hasActiveRoute() : false;
  },
  
  calculateRouteForEvents: (events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>) => {
    const { mapController } = get();
    if (mapController) {
      return mapController.calculateRouteForEvents(events);
    }
    return Promise.resolve();
  },
  
  calculateRouteWithRainAvoidance: (waypoints: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      return mapController.calculateRouteWithRainAvoidance(waypoints);
    }
    return Promise.resolve();
  },
  
  calculateAccessibleRoute: (waypoints: MapCoordinates[]) => {
    const { mapController } = get();
    if (mapController) {
      return mapController.calculateAccessibleRoute(waypoints);
    }
    return Promise.resolve();
  },
  
  // Metro operations
  getMetroExitRecommendation: (attraction: string) => {
    const { mapController } = get();
    return mapController ? mapController.getMetroExitRecommendation(attraction) : null;
  },
  
  calculateMetroExitRoute: (attraction: string, userLocation: MapCoordinates) => {
    const { mapController } = get();
    if (mapController) {
      return mapController.calculateMetroExitRoute(attraction, userLocation);
    }
    return Promise.resolve();
  },
  
  // Accessibility operations
  getNearbyAccessibilityFacilities: (position: MapCoordinates, radius?: number) => {
    const { mapController } = get();
    return mapController ? mapController.getNearbyAccessibilityFacilities(position, radius) : [];
  },
  
  getNearbyLuggageStorage: (position: MapCoordinates, radius?: number) => {
    const { mapController } = get();
    return mapController ? mapController.getNearbyLuggageStorage(position, radius) : [];
  },
  
  getAccessibilityFacilitiesByType: (type: 'elevator' | 'escalator' | 'ramp' | 'accessible_toilet' | 'wheelchair_access') => {
    const { mapController } = get();
    return mapController ? mapController.getAccessibilityFacilitiesByType(type) : [];
  },
  
  getLuggageStorageByType: (type: 'locker' | 'storage_service' | 'hotel_concierge') => {
    const { mapController } = get();
    return mapController ? mapController.getLuggageStorageByType(type) : [];
  }
}));
