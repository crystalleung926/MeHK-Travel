# Models Directory

This directory contains all the data models and type definitions for the application.

## Structure

```
models/
├── Place.ts          # Place entity model and related types
├── index.ts          # Central export file for all models
└── README.md         # This documentation file
```

## Place Model (`Place.ts`)

The Place model defines the structure and behavior for place-related data in the application.

### Core Interfaces

- **`Place`**: Main entity interface with all place properties
- **`CreatePlaceDto`**: Data transfer object for creating new places
- **`UpdatePlaceDto`**: Data transfer object for updating existing places
- **`PlaceQueryParams`**: Query parameters for filtering and pagination
- **`PlaceResponse`**: API response wrapper with pagination support

### Enums

- **`PlaceCategory`**: Predefined categories for places (restaurant, hotel, attraction, etc.)

### Validation

- **`PlaceValidation`**: Validation rules and constraints
- **`PlaceUtils`**: Utility functions for validation, formatting, and calculations

### Key Features

1. **Type Safety**: Full TypeScript support with strict typing
2. **Validation**: Built-in validation rules and utility functions
3. **Geolocation**: Support for latitude/longitude coordinates
4. **Categorization**: Predefined categories for better organization
5. **Pagination**: Built-in support for paginated responses
6. **Search**: Query parameters for searching and filtering
7. **Distance Calculation**: Utility for calculating distances between places

## Usage Examples

### Basic Usage

```typescript
import { Place, CreatePlaceDto, PlaceCategory } from './models/Place'

// Create a new place
const newPlace: CreatePlaceDto = {
  name: 'Central Park',
  description: 'A large public park in Manhattan',
  address: 'New York, NY 10024, USA',
  latitude: 40.785091,
  longitude: -73.968285,
  category: PlaceCategory.ATTRACTION,
  rating: 4.5
}

// Validate before sending
const errors = PlaceUtils.validateCreatePlaceDto(newPlace)
if (errors.length === 0) {
  // Safe to send to API
}
```

### Repository Integration

```typescript
import { placeRepository } from '../repositories/placeRepository'
import { PlaceQueryParams, PlaceCategory } from './models/Place'

// Fetch places with filters
const queryParams: PlaceQueryParams = {
  page: 1,
  limit: 10,
  category: PlaceCategory.RESTAURANT,
  minRating: 4.0,
  sortBy: 'rating',
  sortOrder: 'desc'
}

const places = await placeRepository.getPlaces(queryParams)
```

### Utility Functions

```typescript
import { PlaceUtils } from './models/Place'

// Format place for display
const displayText = PlaceUtils.formatPlaceForDisplay(place)
// Output: "Central Park - New York, NY 10024, USA - (attraction) - ⭐ 4.5/5"

// Calculate distance between two places
const distance = PlaceUtils.getDistanceFromCoordinates(
  place1.latitude, place1.longitude,
  place2.latitude, place2.longitude
)
// Returns distance in kilometers
```

## Adding New Models

When adding new models to the application:

1. Create a new file in the `models/` directory (e.g., `User.ts`)
2. Define the main entity interface
3. Create DTOs for create/update operations
4. Add validation rules and utility functions
5. Export all types from the model file
6. Add exports to `index.ts`
7. Update this README with documentation

### Example Model Structure

```typescript
// User.ts
export interface User {
  id: string
  name: string
  email: string
  // ... other properties
}

export interface CreateUserDto {
  name: string
  email: string
  // ... other properties
}

export interface UpdateUserDto {
  name?: string
  email?: string
  // ... other properties
}

export class UserUtils {
  static validateUser(user: Partial<User>): boolean {
    // Validation logic
  }
}
```

## Best Practices

1. **Use TypeScript**: Always use TypeScript for type safety
2. **Separate DTOs**: Create separate interfaces for create/update operations
3. **Add Validation**: Include validation rules and utility functions
4. **Document Everything**: Add JSDoc comments for complex functions
5. **Use Enums**: Use enums for predefined values
6. **Keep It Simple**: Don't over-engineer simple models
7. **Consistent Naming**: Follow consistent naming conventions
8. **Export Everything**: Export all types from the model file
