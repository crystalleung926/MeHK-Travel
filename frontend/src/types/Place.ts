import { type Position } from './Position';

/**
 * Place model for locations and attractions
 */
export interface Place {
  id: string;
  name: string;
  description?: string;
  position: Position;
  address?: string;
  category?: PlaceCategory;
  rating?: number;
  priceLevel?: PriceLevel;
  openingHours?: OpeningHours;
  photos?: string[];
  website?: string;
  phone?: string;
  amenities?: string[];
  tags?: string[];
  distance?: number; // Distance from user's current location
  isOpen?: boolean;
  reviews?: PlaceReview[];
}

export type PlaceCategory = 
  | 'restaurant' 
  | 'attraction' 
  | 'shopping' 
  | 'hotel' 
  | 'transport' 
  | 'entertainment' 
  | 'culture' 
  | 'nature' 
  | 'sports' 
  | 'health' 
  | 'education' 
  | 'business' 
  | 'other';

export type PriceLevel = 'free' | 'low' | 'medium' | 'high' | 'luxury';

export interface OpeningHours {
  monday?: DayHours;
  tuesday?: DayHours;
  wednesday?: DayHours;
  thursday?: DayHours;
  friday?: DayHours;
  saturday?: DayHours;
  sunday?: DayHours;
  specialHours?: SpecialHours[];
}

export interface DayHours {
  open: string; // Format: "09:00"
  close: string; // Format: "22:00"
  is24Hours?: boolean;
}

export interface SpecialHours {
  date: string; // Format: "2024-12-25"
  hours: DayHours;
  description?: string;
}

export interface PlaceReview {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
  helpful?: number;
}

/**
 * Utility functions for Place
 */
export class PlaceUtils {
  /**
   * Get category display name
   */
  static getCategoryDisplayName(category: PlaceCategory): string {
    const categoryNames: Record<PlaceCategory, string> = {
      restaurant: '餐廳',
      attraction: '景點',
      shopping: '購物',
      hotel: '酒店',
      transport: '交通',
      entertainment: '娛樂',
      culture: '文化',
      nature: '自然',
      sports: '運動',
      health: '健康',
      education: '教育',
      business: '商業',
      other: '其他'
    };
    return categoryNames[category] || '其他';
  }

  /**
   * Get price level display
   */
  static getPriceLevelDisplay(priceLevel: PriceLevel): string {
    const priceDisplays: Record<PriceLevel, string> = {
      free: '免費',
      low: '$',
      medium: '$$',
      high: '$$$',
      luxury: '$$$$'
    };
    return priceDisplays[priceLevel] || '';
  }

  /**
   * Get category color
   */
  static getCategoryColor(category: PlaceCategory): string {
    const colors: Record<PlaceCategory, string> = {
      restaurant: 'bg-orange-100 text-orange-800',
      attraction: 'bg-blue-100 text-blue-800',
      shopping: 'bg-pink-100 text-pink-800',
      hotel: 'bg-purple-100 text-purple-800',
      transport: 'bg-green-100 text-green-800',
      entertainment: 'bg-yellow-100 text-yellow-800',
      culture: 'bg-indigo-100 text-indigo-800',
      nature: 'bg-emerald-100 text-emerald-800',
      sports: 'bg-red-100 text-red-800',
      health: 'bg-teal-100 text-teal-800',
      education: 'bg-gray-100 text-gray-800',
      business: 'bg-slate-100 text-slate-800',
      other: 'bg-gray-100 text-gray-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  }

  /**
   * Check if place is currently open
   */
  static isCurrentlyOpen(openingHours?: OpeningHours): boolean {
    if (!openingHours) return true; // Assume open if no hours provided
    
    const now = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[now.getDay()];
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
    
    const dayHours = openingHours[dayName as keyof OpeningHours] as DayHours;
    if (!dayHours) return true;
    
    if (dayHours.is24Hours) return true;
    
    return currentTime >= dayHours.open && currentTime <= dayHours.close;
  }

  /**
   * Convert Place to EventData format
   */
  static toEventData(place: Place): any {
    return {
      event_name: place.name,
      event_type: place.category || 'other',
      date_start: new Date().toISOString().split('T')[0], // Today's date
      location: place.address || `${place.position.lat}, ${place.position.lng}`,
      price: place.priceLevel === 'free' ? 0 : 100, // Default price
      description: place.description || '',
      coordinates: {
        x: place.position.lat,
        y: place.position.lng
      },
      url: place.website,
      image: place.photos?.[0] || ''
    };
  }

  /**
   * Format rating for display
   */
  static formatRating(rating?: number): string {
    if (!rating) return '無評分';
    return `${rating.toFixed(1)} ⭐`;
  }

  /**
   * Get distance display
   */
  static getDistanceDisplay(distance?: number): string {
    if (!distance) return '';
    return distance < 1000 ? `${Math.round(distance)}m` : `${(distance / 1000).toFixed(1)}km`;
  }
}

// Export Place interface as default
export type { Place as default };
