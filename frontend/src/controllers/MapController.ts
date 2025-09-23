import { Loader } from '@googlemaps/js-api-loader';

export interface MapCoordinates {
  lat: number;
  lng: number;
}

export interface MapMarker {
  id: string;
  position: MapCoordinates;
  title: string;
  label?: string;
  icon?: google.maps.Symbol | string;
  onClick?: () => void;
  infoWindow?: {
    content: string;
  };
}

export interface MapControllerOptions {
  center: MapCoordinates;
  zoom: number;
  mapTypeId?: google.maps.MapTypeId;
  mapTypeControl?: boolean;
  streetViewControl?: boolean;
  fullscreenControl?: boolean;
  zoomControl?: boolean;
  styles?: google.maps.MapTypeStyle[];
}

export class MapController {
  private map: google.maps.Map | null = null;
  private markers: google.maps.Marker[] = [];
  private infoWindows: google.maps.InfoWindow[] = [];
  private directionsRenderer: google.maps.DirectionsRenderer | null = null;
  private directionsService: google.maps.DirectionsService | null = null;
  private isInitialized = false;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Initialize the Google Map
   */
  async initializeMap(container: HTMLElement, options: MapControllerOptions): Promise<void> {
    if (this.isInitialized) {
      console.warn('Map is already initialized');
      return;
    }

    try {
        const loader = new Loader({
          apiKey: this.apiKey,
          version: 'weekly',
          libraries: ['places', 'geometry']
        });

      const google = await loader.load();
      
      this.map = new google.maps.Map(container, {
        center: options.center,
        zoom: options.zoom,
        mapTypeId: options.mapTypeId || google.maps.MapTypeId.ROADMAP,
        mapTypeControl: options.mapTypeControl ?? false,
        streetViewControl: options.streetViewControl ?? false,
        fullscreenControl: options.fullscreenControl ?? false,
        zoomControl: options.zoomControl ?? true,
        styles: options.styles || []
        });

        // Initialize directions service
        this.directionsService = new google.maps.DirectionsService();
        this.directionsRenderer = new google.maps.DirectionsRenderer({
          suppressMarkers: true, // We'll use our custom markers
          polylineOptions: {
            strokeColor: '#8B5CF6', // Purple color for routes
            strokeWeight: 4,
            strokeOpacity: 0.8
          }
        });
        this.directionsRenderer.setMap(this.map);

        this.isInitialized = true;
    } catch (error) {
      console.error('Error initializing Google Maps:', error);
      throw error;
    }
  }

  /**
   * Check if map is initialized
   */
  isMapInitialized(): boolean {
    return this.isInitialized && this.map !== null;
  }

  /**
   * Set map center and zoom
   */
  setCenterAndZoom(center: MapCoordinates, zoom: number): void {
    if (!this.isMapInitialized()) {
      console.warn('Map is not initialized');
      return;
    }

    const lat = Number(center.lat);
    const lng = Number(center.lng);
    
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      this.map!.setCenter({ lat, lng });
      this.map!.setZoom(zoom);
    } else {
      console.warn('Invalid coordinates:', center);
    }
  }

  /**
   * Add a marker to the map
   */
  addMarker(markerData: MapMarker): google.maps.Marker | null {
    if (!this.isMapInitialized()) {
      console.warn('Map is not initialized');
      return null;
    }

    const lat = Number(markerData.position.lat);
    const lng = Number(markerData.position.lng);
    
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      console.warn('Invalid coordinates for marker:', markerData.position);
      return null;
    }

    const marker = new google.maps.Marker({
      position: { lat, lng },
      map: this.map!,
      title: markerData.title,
      label: markerData.label ? {
        text: markerData.label,
        color: 'white',
        fontWeight: 'bold',
        fontSize: '12px'
      } : undefined,
      icon: markerData.icon || {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 20,
        fillColor: '#EF4444',
        fillOpacity: 1,
        strokeColor: 'white',
        strokeWeight: 2
      }
    });

    // Add click listener if provided
    if (markerData.onClick) {
      marker.addListener('click', markerData.onClick);
    }

    // Add info window if provided
    if (markerData.infoWindow) {
      const infoWindow = new google.maps.InfoWindow({
        content: markerData.infoWindow.content
      });

      marker.addListener('click', () => {
        // Close all other info windows
        this.infoWindows.forEach(iw => iw.close());
        infoWindow.open(this.map!, marker);
      });

      this.infoWindows.push(infoWindow);
    }

    this.markers.push(marker);
    return marker;
  }

  /**
   * Remove a marker by ID
   */
  removeMarker(markerId: string): void {
    const markerIndex = this.markers.findIndex(marker => {
      const title = marker.getTitle();
      const label = marker.getLabel();
      const labelText = typeof label === 'string' ? label : label?.text;
      return title === markerId || labelText === markerId;
    });
    
    if (markerIndex !== -1) {
      this.markers[markerIndex].setMap(null);
      this.markers.splice(markerIndex, 1);
    }
  }

  /**
   * Clear all markers
   */
  clearMarkers(): void {
    this.markers.forEach(marker => marker.setMap(null));
    this.markers = [];
    this.infoWindows.forEach(infoWindow => infoWindow.close());
    this.infoWindows = [];
  }

  /**
   * Update marker icon
   */
  updateMarkerIcon(markerId: string, icon: google.maps.Symbol | string): void {
    const marker = this.markers.find(m => {
      const title = m.getTitle();
      const label = m.getLabel();
      const labelText = typeof label === 'string' ? label : label?.text;
      return title === markerId || labelText === markerId;
    });
    
    if (marker) {
      marker.setIcon(icon);
    }
  }

  /**
   * Get map instance (for advanced operations)
   */
  getMapInstance(): google.maps.Map | null {
    return this.map;
  }

  /**
   * Get all markers
   */
  getMarkers(): google.maps.Marker[] {
    return [...this.markers];
  }

  /**
   * Center map on multiple coordinates (fit bounds)
   */
  fitBounds(coordinates: MapCoordinates[]): void {
    if (!this.isMapInitialized() || coordinates.length === 0) {
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    coordinates.forEach(coord => {
      bounds.extend({ lat: coord.lat, lng: coord.lng });
    });
    
    this.map!.fitBounds(bounds);
  }

  /**
   * Add a temporary marker for preview (e.g., on hover)
   */
  addPreviewMarker(position: MapCoordinates, title: string = 'Preview'): google.maps.Marker | null {
    return this.addMarker({
      id: 'preview',
      position,
      title,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 15,
        fillColor: '#3B82F6',
        fillOpacity: 0.8,
        strokeColor: 'white',
        strokeWeight: 2
      }
    });
  }

  /**
   * Remove preview marker
   */
  removePreviewMarker(): void {
    this.removeMarker('preview');
  }

  /**
   * Calculate and display route between multiple waypoints
   */
  async calculateRoute(waypoints: MapCoordinates[]): Promise<void> {
    if (!this.isInitialized || !this.directionsService || !this.directionsRenderer || waypoints.length < 2) {
      return;
    }

    try {
      const request: google.maps.DirectionsRequest = {
        origin: waypoints[0],
        destination: waypoints[waypoints.length - 1],
        waypoints: waypoints.slice(1, -1).map(point => ({
          location: point,
          stopover: true
        })),
        travelMode: google.maps.TravelMode.DRIVING,
        optimizeWaypoints: true, // Optimize the route order
        avoidHighways: false,
        avoidTolls: false
      };

      const result = await this.directionsService.route(request);
      this.directionsRenderer.setDirections(result);
    } catch (error) {
      console.error('Error calculating route:', error);
    }
  }

  /**
   * Clear the current route
   */
  clearRoute(): void {
    if (this.directionsRenderer) {
      this.directionsRenderer.setDirections(null);
    }
  }

  /**
   * Calculate route for events in sequence
   */
  async calculateRouteForEvents(events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>): Promise<void> {
    if (events.length < 2) {
      this.clearRoute();
      return;
    }

    // Sort events by sequence number
    const sortedEvents = events.sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    const waypoints = sortedEvents.map(event => event.coordinates);
    
    await this.calculateRoute(waypoints);
  }

  /**
   * Destroy the map instance
   */
  destroy(): void {
    this.clearMarkers();
    this.clearRoute();
    this.map = null;
    this.directionsRenderer = null;
    this.directionsService = null;
    this.isInitialized = false;
  }
}

// Singleton instance for global use
let mapControllerInstance: MapController | null = null;

export const getMapController = (apiKey?: string): MapController => {
  if (!mapControllerInstance) {
    const key = apiKey || import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!key) {
      throw new Error('Google Maps API key is required');
    }
    mapControllerInstance = new MapController(key);
  }
  return mapControllerInstance;
};

export default MapController;
