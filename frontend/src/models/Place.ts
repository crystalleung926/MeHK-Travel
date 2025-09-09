// Place model definition
export interface Place {
  id: string
  name: string
  description?: string
  address?: string
  latitude?: number
  longitude?: number
  category?: PlaceCategory
  rating?: number
  createdAt?: string
  updatedAt?: string
}

// Place category constants
export const PlaceCategory = {
  RESTAURANT: 'restaurant',
  HOTEL: 'hotel',
  ATTRACTION: 'attraction',
  SHOPPING: 'shopping',
  ENTERTAINMENT: 'entertainment',
  TRANSPORT: 'transport',
  HEALTHCARE: 'healthcare',
  EDUCATION: 'education',
  OTHER: 'other'
} as const

export type PlaceCategory = typeof PlaceCategory[keyof typeof PlaceCategory]

// Place creation DTO (Data Transfer Object)
export interface CreatePlaceDto {
  name: string
  description?: string
  address?: string
  latitude?: number
  longitude?: number
  category?: PlaceCategory
  rating?: number
}

// Place update DTO
export interface UpdatePlaceDto {
  name?: string
  description?: string
  address?: string
  latitude?: number
  longitude?: number
  category?: PlaceCategory
  rating?: number
}

// Place query parameters
export interface PlaceQueryParams {
  page?: number
  limit?: number
  search?: string
  category?: PlaceCategory
  minRating?: number
  maxRating?: number
  sortBy?: 'name' | 'rating' | 'createdAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
}

// Place response from API
export interface PlaceResponse {
  data: Place | Place[]
  message?: string
  status: number
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Place validation rules
export const PlaceValidation = {
  name: {
    required: true,
    minLength: 1,
    maxLength: 100
  },
  description: {
    maxLength: 500
  },
  address: {
    maxLength: 200
  },
  latitude: {
    min: -90,
    max: 90
  },
  longitude: {
    min: -180,
    max: 180
  },
  rating: {
    min: 0,
    max: 5
  }
}

// Place utility functions
export class PlaceUtils {
  static isValidPlace(place: Partial<Place>): boolean {
    return !!(
      place.name &&
      place.name.length >= PlaceValidation.name.minLength &&
      place.name.length <= PlaceValidation.name.maxLength
    )
  }

  static validateCreatePlaceDto(dto: CreatePlaceDto): string[] {
    const errors: string[] = []

    if (!dto.name || dto.name.trim().length === 0) {
      errors.push('Name is required')
    } else if (dto.name.length > PlaceValidation.name.maxLength) {
      errors.push(`Name must be less than ${PlaceValidation.name.maxLength} characters`)
    }

    if (dto.description && dto.description.length > PlaceValidation.description.maxLength) {
      errors.push(`Description must be less than ${PlaceValidation.description.maxLength} characters`)
    }

    if (dto.address && dto.address.length > PlaceValidation.address.maxLength) {
      errors.push(`Address must be less than ${PlaceValidation.address.maxLength} characters`)
    }

    if (dto.latitude !== undefined) {
      if (dto.latitude < PlaceValidation.latitude.min || dto.latitude > PlaceValidation.latitude.max) {
        errors.push(`Latitude must be between ${PlaceValidation.latitude.min} and ${PlaceValidation.latitude.max}`)
      }
    }

    if (dto.longitude !== undefined) {
      if (dto.longitude < PlaceValidation.longitude.min || dto.longitude > PlaceValidation.longitude.max) {
        errors.push(`Longitude must be between ${PlaceValidation.longitude.min} and ${PlaceValidation.longitude.max}`)
      }
    }

    if (dto.rating !== undefined) {
      if (dto.rating < PlaceValidation.rating.min || dto.rating > PlaceValidation.rating.max) {
        errors.push(`Rating must be between ${PlaceValidation.rating.min} and ${PlaceValidation.rating.max}`)
      }
    }

    return errors
  }

  static formatPlaceForDisplay(place: Place): string {
    const parts = [place.name]
    
    if (place.address) {
      parts.push(place.address)
    }
    
    if (place.category) {
      parts.push(`(${place.category})`)
    }
    
    if (place.rating !== undefined) {
      parts.push(`⭐ ${place.rating}/5`)
    }
    
    return parts.join(' - ')
  }

  static getDistanceFromCoordinates(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371 // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1)
    const dLon = this.deg2rad(lon2 - lon1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  private static deg2rad(deg: number): number {
    return deg * (Math.PI / 180)
  }
}
