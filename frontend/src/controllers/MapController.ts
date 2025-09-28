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
  /**
   * @deprecated When using advanced markers (with mapId), styles must be managed via Google Cloud Console.
   * This property is ignored when mapId is present.
   */
  styles?: google.maps.MapTypeStyle[];
}

export interface ShelterPoint {
  id: string;
  name: string;
  position: MapCoordinates;
  type: 'bridge' | 'mall' | 'metro' | 'covered_walkway';
  description: string;
}

export interface MetroExit {
  station: string;
  exit: string;
  position: MapCoordinates;
  description: string;
}

export interface AttractionMetroMapping {
  attraction: string;
  recommendedStation: string;
  recommendedExit: string;
  benefits: string; // e.g., "少走120階樓梯"
  position?: MapCoordinates; // Optional position for metro exit
}

export interface AccessibilityFacility {
  id: string;
  name: string;
  position: MapCoordinates;
  type: 'elevator' | 'escalator' | 'ramp' | 'accessible_toilet' | 'wheelchair_access';
  description: string;
  floor?: string;
  operatingHours?: string;
}

export interface LuggageStorage {
  id: string;
  name: string;
  position: MapCoordinates;
  type: 'locker' | 'storage_service' | 'hotel_concierge';
  description: string;
  price?: string;
  operatingHours?: string;
  capacity?: string;
  features: string[]; // e.g., ['24小時', '監控', '保險']
}

export class MapController {
  private map: google.maps.Map | null = null;
  private markers: google.maps.marker.AdvancedMarkerElement[] = [];
  private infoWindows: google.maps.InfoWindow[] = [];
  private directionsRenderer: google.maps.DirectionsRenderer | null = null;
  private directionsService: google.maps.DirectionsService | null = null;
  private isInitialized = false;
  private apiKey: string;
  private container: HTMLElement | null = null;
  private shelterPoints: ShelterPoint[] = [];
  private attractionMetroMappings: AttractionMetroMapping[] = [];
  private accessibilityFacilities: AccessibilityFacility[] = [];
  private luggageStoragePoints: LuggageStorage[] = [];

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.initializeShelterPoints();
    this.initializeAttractionMetroMappings();
    this.initializeAccessibilityFacilities();
    this.initializeLuggageStoragePoints();
  }

  /**
   * Initialize shelter points for rain avoidance
   */
  private initializeShelterPoints(): void {
    this.shelterPoints = [
      // 中環地區
      {
        id: 'central_bridge_1',
        name: '中環行人天橋',
        position: { lat: 22.2819, lng: 114.1556 },
        type: 'bridge',
        description: '連接中環站與國際金融中心的遮雨行人天橋'
      },
      {
        id: 'central_mall_1',
        name: '國際金融中心商場',
        position: { lat: 22.2847, lng: 114.1581 },
        type: 'mall',
        description: '大型商場，提供完整遮雨通道'
      },
      // 尖沙咀地區
      {
        id: 'tsim_sha_tsui_bridge_1',
        name: '尖沙咀行人天橋',
        position: { lat: 22.2974, lng: 114.1722 },
        type: 'bridge',
        description: '連接尖沙咀站與海港城的遮雨天橋'
      },
      {
        id: 'harbour_city_mall',
        name: '海港城',
        position: { lat: 22.2950, lng: 114.1700 },
        type: 'mall',
        description: '大型購物中心，提供遮雨通道'
      },
      // 銅鑼灣地區
      {
        id: 'causeway_bay_mall_1',
        name: '時代廣場',
        position: { lat: 22.2783, lng: 114.1828 },
        type: 'mall',
        description: '銅鑼灣主要購物中心'
      },
      {
        id: 'causeway_bay_bridge_1',
        name: '銅鑼灣行人天橋',
        position: { lat: 22.2790, lng: 114.1840 },
        type: 'bridge',
        description: '連接銅鑼灣站與購物區的遮雨天橋'
      }
    ];
  }

  /**
   * Initialize attraction to metro exit mappings
   */
  private initializeAttractionMetroMappings(): void {
    this.attractionMetroMappings = [
      {
        attraction: '太平山頂',
        recommendedStation: '中環',
        recommendedExit: 'A出口',
        benefits: '少走120階樓梯，直接到纜車站'
      },
      {
        attraction: '維多利亞港',
        recommendedStation: '尖沙咀',
        recommendedExit: 'E出口',
        benefits: '直接到海濱長廊，避免繞路'
      },
      {
        attraction: '香港迪士尼樂園',
        recommendedStation: '迪士尼',
        recommendedExit: 'A出口',
        benefits: '直接到樂園入口，步行距離最短'
      },
      {
        attraction: '海洋公園',
        recommendedStation: '海洋公園',
        recommendedExit: 'B出口',
        benefits: '直接到公園正門，避免爬坡'
      },
      {
        attraction: '天壇大佛',
        recommendedStation: '東涌',
        recommendedExit: 'B出口',
        benefits: '直接到纜車站，少走200米'
      },
      {
        attraction: '蘭桂坊',
        recommendedStation: '中環',
        recommendedExit: 'D1出口',
        benefits: '直接到蘭桂坊，避免爬坡'
      },
      {
        attraction: '廟街夜市',
        recommendedStation: '佐敦',
        recommendedExit: 'A出口',
        benefits: '直接到廟街，步行距離最短'
      },
      {
        attraction: '女人街',
        recommendedStation: '旺角',
        recommendedExit: 'E2出口',
        benefits: '直接到女人街，避免繞路'
      }
    ];
  }

  /**
   * Initialize accessibility facilities
   */
  private initializeAccessibilityFacilities(): void {
    this.accessibilityFacilities = [
      // 中環地區
      {
        id: 'central_elevator_1',
        name: '中環站A出口電梯',
        position: { lat: 22.2819, lng: 114.1556 },
        type: 'elevator',
        description: '連接地面與地鐵站，適合輪椅使用者',
        floor: '地面 ↔ 地鐵站',
        operatingHours: '06:00-24:00'
      },
      {
        id: 'central_escalator_1',
        name: '中環站B出口扶手電梯',
        position: { lat: 22.2825, lng: 114.1560 },
        type: 'escalator',
        description: '連接地面與地鐵站，適合視障人士',
        floor: '地面 ↔ 地鐵站',
        operatingHours: '06:00-24:00'
      },
      {
        id: 'central_accessible_toilet_1',
        name: '中環站無障礙洗手間',
        position: { lat: 22.2815, lng: 114.1550 },
        type: 'accessible_toilet',
        description: '設有輪椅通道的無障礙洗手間',
        floor: '地鐵站內',
        operatingHours: '06:00-24:00'
      },
      // 尖沙咀地區
      {
        id: 'tsim_sha_tsui_elevator_1',
        name: '尖沙咀站E出口電梯',
        position: { lat: 22.2974, lng: 114.1722 },
        type: 'elevator',
        description: '連接地面與海濱長廊，適合輪椅使用者',
        floor: '地面 ↔ 海濱',
        operatingHours: '06:00-24:00'
      },
      {
        id: 'tsim_sha_tsui_ramp_1',
        name: '尖沙咀海濱長廊斜坡',
        position: { lat: 22.2950, lng: 114.1700 },
        type: 'ramp',
        description: '連接海濱長廊與星光大道的無障礙斜坡',
        floor: '海濱長廊',
        operatingHours: '24小時'
      },
      // 銅鑼灣地區
      {
        id: 'causeway_bay_elevator_1',
        name: '銅鑼灣站A出口電梯',
        position: { lat: 22.2783, lng: 114.1828 },
        type: 'elevator',
        description: '連接地鐵站與時代廣場，適合輪椅使用者',
        floor: '地鐵站 ↔ 商場',
        operatingHours: '06:00-24:00'
      },
      {
        id: 'causeway_bay_wheelchair_access_1',
        name: '時代廣場無障礙通道',
        position: { lat: 22.2780, lng: 114.1825 },
        type: 'wheelchair_access',
        description: '商場主要入口的無障礙通道',
        floor: '地面層',
        operatingHours: '10:00-22:00'
      },
      // 機場快線
      {
        id: 'airport_elevator_1',
        name: '機場快線中環站電梯',
        position: { lat: 22.2819, lng: 114.1556 },
        type: 'elevator',
        description: '連接機場快線與地鐵站，適合攜帶行李旅客',
        floor: '機場快線 ↔ 地鐵站',
        operatingHours: '05:50-01:15'
      }
    ];
  }

  /**
   * Initialize luggage storage points
   */
  private initializeLuggageStoragePoints(): void {
    this.luggageStoragePoints = [
      // 機場
      {
        id: 'airport_luggage_1',
        name: '香港國際機場行李寄存',
        position: { lat: 22.3080, lng: 113.9185 },
        type: 'storage_service',
        description: '機場官方行李寄存服務',
        price: 'HKD 60/件/天',
        operatingHours: '24小時',
        capacity: '大中小型行李',
        features: ['24小時', '監控', '保險', '機場直達']
      },
      // 中環
      {
        id: 'central_luggage_1',
        name: '中環站行李寄存櫃',
        position: { lat: 22.2819, lng: 114.1556 },
        type: 'locker',
        description: '地鐵站內行李寄存櫃',
        price: 'HKD 20-40/天',
        operatingHours: '06:00-24:00',
        capacity: '中小型行李',
        features: ['24小時', '監控', '電子鎖']
      },
      {
        id: 'central_luggage_2',
        name: '國際金融中心行李寄存',
        position: { lat: 22.2847, lng: 114.1581 },
        type: 'storage_service',
        description: '商場內行李寄存服務',
        price: 'HKD 50/件/天',
        operatingHours: '10:00-22:00',
        capacity: '大中小型行李',
        features: ['監控', '保險', '商場內']
      },
      // 尖沙咀
      {
        id: 'tsim_sha_tsui_luggage_1',
        name: '尖沙咀站行李寄存櫃',
        position: { lat: 22.2974, lng: 114.1722 },
        type: 'locker',
        description: '地鐵站內行李寄存櫃',
        price: 'HKD 20-40/天',
        operatingHours: '06:00-24:00',
        capacity: '中小型行李',
        features: ['24小時', '監控', '電子鎖']
      },
      {
        id: 'tsim_sha_tsui_luggage_2',
        name: '海港城行李寄存',
        position: { lat: 22.2950, lng: 114.1700 },
        type: 'storage_service',
        description: '商場內行李寄存服務',
        price: 'HKD 45/件/天',
        operatingHours: '10:00-22:00',
        capacity: '大中小型行李',
        features: ['監控', '保險', '商場內']
      },
      // 銅鑼灣
      {
        id: 'causeway_bay_luggage_1',
        name: '銅鑼灣站行李寄存櫃',
        position: { lat: 22.2783, lng: 114.1828 },
        type: 'locker',
        description: '地鐵站內行李寄存櫃',
        price: 'HKD 20-40/天',
        operatingHours: '06:00-24:00',
        capacity: '中小型行李',
        features: ['24小時', '監控', '電子鎖']
      },
      {
        id: 'causeway_bay_luggage_2',
        name: '時代廣場行李寄存',
        position: { lat: 22.2780, lng: 114.1825 },
        type: 'storage_service',
        description: '商場內行李寄存服務',
        price: 'HKD 50/件/天',
        operatingHours: '10:00-22:00',
        capacity: '大中小型行李',
        features: ['監控', '保險', '商場內']
      },
      // 酒店行李寄存
      {
        id: 'hotel_luggage_1',
        name: '半島酒店行李寄存',
        position: { lat: 22.2950, lng: 114.1700 },
        type: 'hotel_concierge',
        description: '酒店禮賓部行李寄存服務',
        price: 'HKD 100/件/天',
        operatingHours: '24小時',
        capacity: '大中小型行李',
        features: ['24小時', '監控', '保險', '酒店服務']
      }
    ];
  }

  /**
   * Initialize the Google Map
   */
  async initializeMap(container: HTMLElement, options: MapControllerOptions): Promise<void> {
    if (this.isInitialized && this.container === container) {
      console.warn('Map is already initialized for this container');
      return;
    }

    // If map is initialized for a different container, clean up first
    if (this.isInitialized && this.container !== container) {
      console.log('Map was initialized for different container, cleaning up...');
      this.reset();
    }

    try {
        const loader = new Loader({
          apiKey: this.apiKey,
          version: 'weekly',
          libraries: ['places', 'geometry', 'marker']
        });

      const google = await loader.load();
      
      // When using mapId, styles cannot be set directly - they must be managed via Google Cloud Console
      const mapOptions: google.maps.MapOptions = {
        center: options.center,
        zoom: options.zoom,
        mapId: 'DEMO_MAP_ID', // Required for advanced markers
        mapTypeId: options.mapTypeId || google.maps.MapTypeId.ROADMAP,
        mapTypeControl: options.mapTypeControl ?? false,
        streetViewControl: options.streetViewControl ?? false,
        fullscreenControl: options.fullscreenControl ?? false,
        zoomControl: options.zoomControl ?? true
      };
      
      // Only add styles if no mapId is specified (for backward compatibility)
      // Note: With advanced markers, styles should be managed via Google Cloud Console
      if (!mapOptions.mapId && options.styles) {
        mapOptions.styles = options.styles;
      }
      
      this.map = new google.maps.Map(container, mapOptions);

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

        this.container = container;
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
   * Get the current container element
   */
  getContainer(): HTMLElement | null {
    return this.container;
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
  addMarker(markerData: MapMarker): google.maps.marker.AdvancedMarkerElement | null {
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

    // Create content for advanced marker
    let content: HTMLElement | google.maps.marker.PinElement;
    
    if (typeof markerData.icon === 'string' && markerData.icon.startsWith('http')) {
      // Use image icon
      const img = document.createElement('img');
      img.src = markerData.icon;
      img.width = 32;
      img.height = 32;
      img.style.borderRadius = '50%';
      content = img;
    } else {
      // Use PinElement for default styling
      const pinElement = new google.maps.marker.PinElement({
        background: '#EF4444',
        borderColor: 'white',
        glyphColor: 'white',
        glyph: markerData.label || '',
        scale: 1.2
      });
      content = pinElement.element;
    }

    const marker = new google.maps.marker.AdvancedMarkerElement({
      position: { lat, lng },
      map: this.map!,
      title: markerData.title,
      content: content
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
        infoWindow.open({
          map: this.map!,
          anchor: marker
        });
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
      return marker.title === markerId;
    });
    
    if (markerIndex !== -1) {
      this.markers[markerIndex].map = null;
      this.markers.splice(markerIndex, 1);
    }
  }

  /**
   * Clear all markers
   */
  clearMarkers(): void {
    this.markers.forEach(marker => marker.map = null);
    this.markers = [];
    this.infoWindows.forEach(infoWindow => infoWindow.close());
    this.infoWindows = [];
  }

  /**
   * Update marker icon
   */
  updateMarkerIcon(markerId: string, icon: google.maps.Symbol | string): void {
    const marker = this.markers.find(m => m.title === markerId);
    
    if (marker) {
      // For advanced markers, we need to update the content
      let content: HTMLElement | google.maps.marker.PinElement;
      
      if (typeof icon === 'string' && icon.startsWith('http')) {
        const img = document.createElement('img');
        img.src = icon;
        img.width = 32;
        img.height = 32;
        img.style.borderRadius = '50%';
        content = img;
      } else {
        const pinElement = new google.maps.marker.PinElement({
          background: '#EF4444',
          borderColor: 'white',
          glyphColor: 'white',
          scale: 1.2
        });
        content = pinElement.element;
      }
      
      marker.content = content;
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
  getMarkers(): google.maps.marker.AdvancedMarkerElement[] {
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
  addPreviewMarker(position: MapCoordinates, title: string = 'Preview'): google.maps.marker.AdvancedMarkerElement | null {
    return this.addMarker({
      id: 'preview',
      position,
      title,
      label: 'P' // Preview marker label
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
    console.log('🗺️ calculateRoute called with waypoints:', waypoints);
    console.log('🗺️ Map initialized:', this.isInitialized);
    console.log('🗺️ Directions service:', !!this.directionsService);
    console.log('🗺️ Directions renderer:', !!this.directionsRenderer);
    
    if (!this.isInitialized || !this.directionsService || !this.directionsRenderer || waypoints.length < 2) {
      console.log('🗺️ Route calculation skipped due to missing requirements');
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

      console.log('🗺️ Sending directions request:', request);
      const result = await this.directionsService.route(request);
      console.log('🗺️ Directions result:', result);
      this.directionsRenderer.setDirections(result);
      
      // Center the map on the route
      if (result.routes && result.routes.length > 0) {
        const route = result.routes[0];
        if (route.bounds) {
          this.map?.fitBounds(route.bounds);
          console.log('🗺️ Map centered on route bounds');
        } else if (route.legs && route.legs.length > 0) {
          // Fallback: center on the middle of the route
          const firstLeg = route.legs[0];
          const lastLeg = route.legs[route.legs.length - 1];
          const startLat = firstLeg.start_location.lat();
          const startLng = firstLeg.start_location.lng();
          const endLat = lastLeg.end_location.lat();
          const endLng = lastLeg.end_location.lng();
          
          const centerLat = (startLat + endLat) / 2;
          const centerLng = (startLng + endLng) / 2;
          
          this.map?.setCenter({ lat: centerLat, lng: centerLng });
          console.log('🗺️ Map centered on route middle point');
        }
      }
      
      console.log('🗺️ Route displayed successfully');
    } catch (error) {
      console.error('❌ Error calculating route:', error);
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
   * Check if there's an active route being displayed
   */
  hasActiveRoute(): boolean {
    if (!this.directionsRenderer) {
      return false;
    }
    
    // Check if directions are set
    const directions = this.directionsRenderer.getDirections();
    return directions !== null && directions !== undefined;
  }

  /**
   * Get the Google Maps instance
   */
  getMap(): google.maps.Map | null {
    return this.map;
  }

  /**
   * Trigger map resize to fix display issues after tab visibility changes
   */
  triggerResize(): void {
    if (this.map) {
      google.maps.event.trigger(this.map, 'resize');
      console.log('🗺️ Map resize triggered');
    }
  }

  /**
   * Center map to current user location
   */
  async centerToCurrentLocation(): Promise<void> {
    if (!this.map) {
      console.warn('🗺️ Map not initialized');
      return;
    }

    if (!navigator.geolocation) {
      console.warn('🗺️ Geolocation not supported');
      return;
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
      });

      const currentLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      // Center the map to current location with appropriate zoom
      this.map.setCenter(currentLocation);
      this.map.setZoom(17); // Good zoom level for current location

      console.log('🗺️ Map centered to current location:', currentLocation);
    } catch (error) {
      console.error('🗺️ Error getting current location:', error);
      throw error;
    }
  }

  /**
   * Calculate route for events in sequence
   */
  async calculateRouteForEvents(events: Array<{ coordinates: MapCoordinates; sequenceNumber: number }>): Promise<void> {
    console.log('🗺️ calculateRouteForEvents called with events:', events);
    
    if (events.length < 2) {
      console.log('🗺️ Not enough events for route calculation, clearing route');
      this.clearRoute();
      return;
    }

    // Sort events by sequence number
    const sortedEvents = events.sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    const waypoints = sortedEvents.map(event => event.coordinates);
    
    console.log('🗺️ Calculating route with waypoints:', waypoints);
    await this.calculateRoute(waypoints);
  }

  /**
   * Calculate route with rain avoidance mode
   */
  async calculateRouteWithRainAvoidance(waypoints: MapCoordinates[]): Promise<number | void> {
    console.log('🌧️ Calculating route with rain avoidance:', waypoints);
    
    if (!this.isInitialized || !this.directionsService || !this.directionsRenderer || waypoints.length < 2) {
      console.log('🌧️ Route calculation skipped due to missing requirements');
      return;
    }

    try {
      // Find nearby shelter points for each waypoint
      const enhancedWaypoints = await this.findShelterPointsForRoute(waypoints);
      
      const request: google.maps.DirectionsRequest = {
        origin: enhancedWaypoints[0],
        destination: enhancedWaypoints[enhancedWaypoints.length - 1],
        waypoints: enhancedWaypoints.slice(1, -1).map(point => ({
          location: point,
          stopover: true
        })),
        travelMode: google.maps.TravelMode.WALKING, // Use walking for rain avoidance
        optimizeWaypoints: true,
        avoidHighways: false,
        avoidTolls: false
      };

      console.log('🌧️ Sending rain avoidance directions request:', request);
      const result = await this.directionsService.route(request);
      console.log('🌧️ Rain avoidance directions result:', result);
      
      // Calculate shelter coverage percentage
      const shelterCoverage = this.calculateShelterCoverage(result);
      
      this.directionsRenderer.setDirections(result);
      console.log(`🌧️ Route displayed with ${shelterCoverage}% shelter coverage`);
      
      return shelterCoverage;
    } catch (error) {
      console.error('❌ Error calculating rain avoidance route:', error);
    }
  }

  /**
   * Find shelter points near route waypoints
   */
  private async findShelterPointsForRoute(waypoints: MapCoordinates[]): Promise<MapCoordinates[]> {
    const enhancedWaypoints: MapCoordinates[] = [];
    
    for (let i = 0; i < waypoints.length; i++) {
      const waypoint = waypoints[i];
      enhancedWaypoints.push(waypoint);
      
      // Find nearby shelter points (within 200m)
      const nearbyShelters = this.shelterPoints.filter(shelter => {
        const distance = this.calculateDistance(waypoint, shelter.position);
        return distance < 200; // 200 meters
      });
      
      // Add the closest shelter point as an intermediate waypoint
      if (nearbyShelters.length > 0 && i < waypoints.length - 1) {
        const closestShelter = nearbyShelters.reduce((closest, current) => {
          const closestDist = this.calculateDistance(waypoint, closest.position);
          const currentDist = this.calculateDistance(waypoint, current.position);
          return currentDist < closestDist ? current : closest;
        });
        
        enhancedWaypoints.push(closestShelter.position);
        console.log(`🌧️ Added shelter point: ${closestShelter.name}`);
      }
    }
    
    return enhancedWaypoints;
  }

  /**
   * Calculate shelter coverage percentage for a route
   */
  private calculateShelterCoverage(result: google.maps.DirectionsResult): number {
    // This is a simplified calculation - in a real implementation,
    // you would analyze the route segments and check for shelter coverage
    const route = result.routes[0];
    const legs = route.legs;
    
    let totalDistance = 0;
    let shelteredDistance = 0;
    
    legs.forEach(leg => {
      const legDistance = leg.distance?.value || 0;
      totalDistance += legDistance;
      
      // Estimate shelter coverage based on proximity to shelter points
      const legStart = leg.start_location;
      const legEnd = leg.end_location;
      
      const hasShelter = this.shelterPoints.some(shelter => {
        const distToStart = this.calculateDistance(
          { lat: legStart.lat(), lng: legStart.lng() },
          shelter.position
        );
        const distToEnd = this.calculateDistance(
          { lat: legEnd.lat(), lng: legEnd.lng() },
          shelter.position
        );
        return distToStart < 100 || distToEnd < 100; // Within 100m of shelter
      });
      
      if (hasShelter) {
        shelteredDistance += legDistance * 0.6; // Assume 60% coverage when shelter is nearby
      }
    });
    
    return totalDistance > 0 ? Math.round((shelteredDistance / totalDistance) * 100) : 0;
  }

  /**
   * Calculate distance between two coordinates in meters
   */
  private calculateDistance(point1: MapCoordinates, point2: MapCoordinates): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = point1.lat * Math.PI / 180;
    const φ2 = point2.lat * Math.PI / 180;
    const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
    const Δλ = (point2.lng - point1.lng) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  /**
   * Get metro exit recommendation for an attraction
   */
  getMetroExitRecommendation(attraction: string): AttractionMetroMapping | null {
    return this.attractionMetroMappings.find(mapping => 
      mapping.attraction.toLowerCase().includes(attraction.toLowerCase()) ||
      attraction.toLowerCase().includes(mapping.attraction.toLowerCase())
    ) || null;
  }

  /**
   * Calculate two-stage route: metro exit to attraction
   */
  async calculateMetroExitRoute(attraction: string, userLocation: MapCoordinates): Promise<{
    metroExit: AttractionMetroMapping;
    routeToExit: google.maps.DirectionsResult;
    routeToAttraction: google.maps.DirectionsResult;
  } | null> {
    const recommendation = this.getMetroExitRecommendation(attraction);
    if (!recommendation) {
      console.log('🚇 No metro exit recommendation found for:', attraction);
      return null;
    }

    console.log('🚇 Calculating metro exit route for:', attraction);
    console.log('🚇 Recommended exit:', recommendation.recommendedExit);

    try {
      // Stage 1: User location to metro exit
      const routeToExit = await this.directionsService!.route({
        origin: userLocation,
        destination: recommendation.position || { lat: 22.2819, lng: 114.1556 }, // Default to Central
        travelMode: google.maps.TravelMode.TRANSIT,
        transitOptions: {
          modes: [google.maps.TransitMode.SUBWAY]
        }
      });

      // Stage 2: Metro exit to attraction (this would need actual attraction coordinates)
      const attractionCoords = { lat: 22.2819, lng: 114.1556 }; // Placeholder
      const routeToAttraction = await this.directionsService!.route({
        origin: recommendation.position || { lat: 22.2819, lng: 114.1556 },
        destination: attractionCoords,
        travelMode: google.maps.TravelMode.WALKING
      });

      return {
        metroExit: recommendation,
        routeToExit: routeToExit,
        routeToAttraction: routeToAttraction
      };
    } catch (error) {
      console.error('❌ Error calculating metro exit route:', error);
      return null;
    }
  }

  /**
   * Calculate route with accessibility considerations
   */
  async calculateAccessibleRoute(waypoints: MapCoordinates[]): Promise<void> {
    console.log('♿ Calculating accessible route:', waypoints);
    
    if (!this.isInitialized || !this.directionsService || !this.directionsRenderer || waypoints.length < 2) {
      console.log('♿ Route calculation skipped due to missing requirements');
      return;
    }

    try {
      // Find nearby accessibility facilities for each waypoint
      const enhancedWaypoints = await this.findAccessibilityFacilitiesForRoute(waypoints);
      
      const request: google.maps.DirectionsRequest = {
        origin: enhancedWaypoints[0],
        destination: enhancedWaypoints[enhancedWaypoints.length - 1],
        waypoints: enhancedWaypoints.slice(1, -1).map(point => ({
          location: point,
          stopover: true
        })),
        travelMode: google.maps.TravelMode.WALKING, // Use walking for accessibility
        optimizeWaypoints: true,
        avoidHighways: false,
        avoidTolls: false
      };

      console.log('♿ Sending accessible directions request:', request);
      const result = await this.directionsService.route(request);
      console.log('♿ Accessible directions result:', result);
      
      this.directionsRenderer.setDirections(result);
      console.log('♿ Accessible route displayed successfully');
    } catch (error) {
      console.error('❌ Error calculating accessible route:', error);
    }
  }

  /**
   * Find accessibility facilities near route waypoints
   */
  private async findAccessibilityFacilitiesForRoute(waypoints: MapCoordinates[]): Promise<MapCoordinates[]> {
    const enhancedWaypoints: MapCoordinates[] = [];
    
    for (let i = 0; i < waypoints.length; i++) {
      const waypoint = waypoints[i];
      enhancedWaypoints.push(waypoint);
      
      // Find nearby accessibility facilities (within 150m)
      const nearbyFacilities = this.accessibilityFacilities.filter(facility => {
        const distance = this.calculateDistance(waypoint, facility.position);
        return distance < 150; // 150 meters
      });
      
      // Add the closest elevator or accessible facility as an intermediate waypoint
      if (nearbyFacilities.length > 0 && i < waypoints.length - 1) {
        const closestFacility = nearbyFacilities.reduce((closest, current) => {
          const closestDist = this.calculateDistance(waypoint, closest.position);
          const currentDist = this.calculateDistance(waypoint, current.position);
          return currentDist < closestDist ? current : closest;
        });
        
        enhancedWaypoints.push(closestFacility.position);
        console.log(`♿ Added accessibility facility: ${closestFacility.name}`);
      }
    }
    
    return enhancedWaypoints;
  }

  /**
   * Get nearby accessibility facilities
   */
  getNearbyAccessibilityFacilities(position: MapCoordinates, radius: number = 200): AccessibilityFacility[] {
    return this.accessibilityFacilities.filter(facility => {
      const distance = this.calculateDistance(position, facility.position);
      return distance <= radius;
    });
  }

  /**
   * Get nearby luggage storage points
   */
  getNearbyLuggageStorage(position: MapCoordinates, radius: number = 500): LuggageStorage[] {
    return this.luggageStoragePoints.filter(storage => {
      const distance = this.calculateDistance(position, storage.position);
      return distance <= radius;
    });
  }

  /**
   * Get accessibility facilities by type
   */
  getAccessibilityFacilitiesByType(type: AccessibilityFacility['type']): AccessibilityFacility[] {
    return this.accessibilityFacilities.filter(facility => facility.type === type);
  }

  /**
   * Get luggage storage by type
   */
  getLuggageStorageByType(type: LuggageStorage['type']): LuggageStorage[] {
    return this.luggageStoragePoints.filter(storage => storage.type === type);
  }

  /**
   * Reset map state (useful when switching containers)
   */
  reset(): void {
    this.clearMarkers();
    this.clearRoute();
    this.map = null;
    this.directionsRenderer = null;
    this.directionsService = null;
    this.isInitialized = false;
    this.container = null;
  }

  /**
   * Destroy the map instance
   */
  destroy(): void {
    this.reset();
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
