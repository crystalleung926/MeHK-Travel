"""
Example demonstrating the difference between Pydantic's built-in methods and custom from_dict

This file shows when you need from_dict and when you don't with Pydantic models.
"""

from typing import Dict, Any
from pydantic import BaseModel, Field
from .place_model import PlaceModel, PlaceType, PlaceDistrict, PlaceLocation


# Example 1: Simple Pydantic model WITHOUT custom from_dict
class SimplePlace(BaseModel):
    name: str
    place_type: str
    rating: float = 0.0


# Example 2: Complex Pydantic model WITH custom from_dict
class ComplexPlace(BaseModel):
    name: str
    place_type: PlaceType
    location: PlaceLocation
    tags: list = Field(default_factory=list)
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'ComplexPlace':
        """Custom from_dict method for complex data transformation"""
        # You might need this if you're doing custom data transformation
        # For example, handling nested objects or data validation
        
        # Example: Transform flat dictionary to nested structure
        if 'address' in data and 'district' in data:
            # If data comes in flat format, restructure it
            location_data = {
                'address': data.pop('address'),
                'district': data.pop('district'),
                'latitude': data.pop('latitude', None),
                'longitude': data.pop('longitude', None)
            }
            data['location'] = location_data
        
        return cls(**data)


def demonstrate_pydantic_methods():
    """Demonstrate different ways to create Pydantic models from dictionaries"""
    
    print("=== Pydantic Model Creation Examples ===\n")
    
    # Sample data
    simple_data = {
        "name": "Central Park",
        "place_type": "attraction",
        "rating": 4.5
    }
    
    complex_data = {
        "name": "Hong Kong Disneyland",
        "place_type": "attraction",
        "address": "Hong Kong Disneyland Resort",
        "district": "islands",
        "latitude": 22.3080,
        "longitude": 114.1694,
        "tags": ["family", "entertainment", "theme_park"]
    }
    
    # Method 1: Using Pydantic's built-in parse_obj (RECOMMENDED)
    print("1. Using Pydantic's built-in parse_obj:")
    try:
        simple_place = SimplePlace.parse_obj(simple_data)
        print(f"   ✅ Success: {simple_place.name} - {simple_place.place_type}")
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Method 2: Using Pydantic's built-in __init__ (ALSO RECOMMENDED)
    print("\n2. Using Pydantic's built-in __init__:")
    try:
        simple_place = SimplePlace(**simple_data)
        print(f"   ✅ Success: {simple_place.name} - {simple_place.place_type}")
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Method 3: Using custom from_dict (ONLY when needed)
    print("\n3. Using custom from_dict (for complex transformations):")
    try:
        complex_place = ComplexPlace.from_dict(complex_data)
        print(f"   ✅ Success: {complex_place.name} - {complex_place.location.address}")
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Method 4: Using Pydantic's built-in for complex data (ALSO WORKS)
    print("\n4. Using Pydantic's built-in for complex data:")
    try:
        # Restructure data to match model structure
        structured_data = {
            "name": complex_data["name"],
            "place_type": complex_data["place_type"],
            "location": {
                "address": complex_data["address"],
                "district": complex_data["district"],
                "latitude": complex_data["latitude"],
                "longitude": complex_data["longitude"]
            },
            "tags": complex_data["tags"]
        }
        complex_place = ComplexPlace(**structured_data)
        print(f"   ✅ Success: {complex_place.name} - {complex_place.location.address}")
    except Exception as e:
        print(f"   ❌ Error: {e}")


def demonstrate_place_model_usage():
    """Demonstrate how to use the PlaceModel"""
    
    print("\n=== PlaceModel Usage Examples ===\n")
    
    # Sample place data
    place_data = {
        "name": "The Peak",
        "name_zh": "太平山頂",
        "description": "Famous viewpoint overlooking Hong Kong",
        "description_zh": "俯瞰香港的著名觀景點",
        "place_type": "attraction",
        "location": {
            "address": "The Peak, Central, Hong Kong",
            "district": "central_western",
            "latitude": 22.2711,
            "longitude": 114.1498,
            "mtr_station": "Central",
            "walking_time": 15
        },
        "tags": ["viewpoint", "tourist", "scenic"],
        "rating": {
            "overall": 4.3,
            "google_rating": 4.2,
            "review_count": 1500
        }
    }
    
    # Method 1: Using Pydantic's built-in methods (RECOMMENDED)
    print("1. Using Pydantic's built-in methods:")
    try:
        place = PlaceModel(**place_data)
        print(f"   ✅ Success: {place.name} ({place.name_zh})")
        print(f"   📍 Location: {place.location.address}")
        print(f"   ⭐ Rating: {place.rating.overall if place.rating else 'N/A'}")
        
        # Convert to dictionary
        place_dict = place.to_dict()
        print(f"   📄 Dictionary keys: {list(place_dict.keys())}")
        
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Method 2: Using custom from_dict (if you need special handling)
    print("\n2. Using custom from_dict:")
    try:
        place = PlaceModel.from_dict(place_data)
        print(f"   ✅ Success: {place.name} ({place.name_zh})")
        
        # Test language-specific methods
        print(f"   🇨🇳 Chinese name: {place.get_display_name('zh')}")
        print(f"   🇬🇧 English name: {place.get_display_name('en')}")
        
    except Exception as e:
        print(f"   ❌ Error: {e}")


if __name__ == "__main__":
    demonstrate_pydantic_methods()
    demonstrate_place_model_usage()
