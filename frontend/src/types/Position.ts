/**
 * Position model for geographic coordinates
 */
export interface Position {
  lat: number;
  lng: number;
}

/**
 * Utility functions for Position
 */
export class PositionUtils {
  /**
   * Calculate distance between two positions in meters
   */
  static calculateDistance(pos1: Position, pos2: Position): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = pos1.lat * Math.PI / 180;
    const φ2 = pos2.lat * Math.PI / 180;
    const Δφ = (pos2.lat - pos1.lat) * Math.PI / 180;
    const Δλ = (pos2.lng - pos1.lng) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  /**
   * Format distance for display
   */
  static formatDistance(distanceInMeters: number): string {
    if (distanceInMeters < 1000) {
      return `${Math.round(distanceInMeters)}m`;
    } else {
      return `${(distanceInMeters / 1000).toFixed(1)}km`;
    }
  }

  /**
   * Check if position is valid
   */
  static isValid(position: Position): boolean {
    return position.lat >= -90 && position.lat <= 90 && 
           position.lng >= -180 && position.lng <= 180;
  }

  /**
   * Convert to Google Maps format
   */
  static toGoogleMaps(position: Position): google.maps.LatLngLiteral {
    return { lat: position.lat, lng: position.lng };
  }

  /**
   * Convert from Google Maps format
   */
  static fromGoogleMaps(latLng: google.maps.LatLngLiteral): Position {
    return { lat: latLng.lat, lng: latLng.lng };
  }
}

// Export Position interface as default
export type { Position as default };
