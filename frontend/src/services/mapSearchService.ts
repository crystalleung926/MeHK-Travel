// Map Search Service for Google Places API integration
export interface SearchResult {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  types?: string[];
  rating?: number;
  price_level?: number;
}

export class MapSearchService {
  // private apiKey: string;
  // private baseUrl = 'https://maps.googleapis.com/maps/api/place';

  constructor(_apiKey?: string) {
    // In production, this should come from environment variables
    // this.apiKey = apiKey || 'YOUR_GOOGLE_API_KEY';
  }

  // Search for places using backend API
  async searchPlaces(query: string, location: string = 'Hong Kong'): Promise<SearchResult[]> {
    if (!query.trim()) return [];

    try {
      // Use backend API instead of direct Google Places API
      const response = await fetch(
        `/api/v1/places/search?query=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}`
      );
      
      if (!response.ok) {
        throw new Error(`Search API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        return data.data.places;
      } else {
        throw new Error(data.message || 'Search failed');
      }
    } catch (error) {
      console.error('Search places error:', error);
      // Fallback to mock data if API fails
      return this.getMockSearchResults(query);
    }
  }

  // Get place details by place_id
  async getPlaceDetails(placeId: string): Promise<SearchResult | null> {
    try {
      // Use backend API instead of direct Google Places API
      const response = await fetch(`/api/v1/places/details/${placeId}`);
      
      if (!response.ok) {
        throw new Error(`Place details API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to get place details');
      }
    } catch (error) {
      console.error('Get place details error:', error);
      // Fallback to mock data if API fails
      return this.getMockPlaceDetails(placeId);
    }
  }

  // Mock search results for development
  private getMockSearchResults(query: string): SearchResult[] {
    const mockResults: SearchResult[] = [
      {
        place_id: '1',
        name: `${query} - 中環`,
        formatted_address: `${query}, 中環, 香港`,
        geometry: {
          location: {
            lat: 22.2819 + (Math.random() - 0.5) * 0.01,
            lng: 114.1553 + (Math.random() - 0.5) * 0.01
          }
        },
        types: ['establishment', 'point_of_interest'],
        rating: 4.2 + Math.random() * 0.8,
        price_level: Math.floor(Math.random() * 4)
      },
      {
        place_id: '2',
        name: `${query} - 銅鑼灣`,
        formatted_address: `${query}, 銅鑼灣, 香港`,
        geometry: {
          location: {
            lat: 22.2783 + (Math.random() - 0.5) * 0.01,
            lng: 114.1747 + (Math.random() - 0.5) * 0.01
          }
        },
        types: ['establishment', 'point_of_interest'],
        rating: 4.0 + Math.random() * 0.8,
        price_level: Math.floor(Math.random() * 4)
      },
      {
        place_id: '3',
        name: `${query} - 尖沙咀`,
        formatted_address: `${query}, 尖沙咀, 香港`,
        geometry: {
          location: {
            lat: 22.2974 + (Math.random() - 0.5) * 0.01,
            lng: 114.1724 + (Math.random() - 0.5) * 0.01
          }
        },
        types: ['establishment', 'point_of_interest'],
        rating: 4.1 + Math.random() * 0.8,
        price_level: Math.floor(Math.random() * 4)
      }
    ];

    return mockResults.slice(0, Math.min(3, Math.floor(Math.random() * 3) + 1));
  }

  // Mock place details for development
  private getMockPlaceDetails(placeId: string): SearchResult {
    return {
      place_id: placeId,
      name: `Selected Location ${placeId}`,
      formatted_address: `Selected Location, Hong Kong`,
      geometry: {
        location: {
          lat: 22.3193 + (Math.random() - 0.5) * 0.1,
          lng: 114.1694 + (Math.random() - 0.5) * 0.1
        }
      },
      types: ['establishment', 'point_of_interest'],
      rating: 4.0 + Math.random() * 1.0,
      price_level: Math.floor(Math.random() * 4)
    };
  }
}

// Export singleton instance
export const mapSearchService = new MapSearchService();
