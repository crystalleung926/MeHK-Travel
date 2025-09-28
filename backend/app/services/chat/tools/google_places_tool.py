"""
Google Places API Tool for finding nearby facilities
Specifically optimized for toilet/bathroom searches using Google Places API
"""

import json
import logging
import os
import requests
from typing import Dict, Any, List, Optional
from langchain.tools import tool
from app.config.api_config import APIConfig

logger = logging.getLogger(__name__)

def get_google_places_language_code(user_language: str = None) -> str:
    """
    Map user language preferences to Google Places API language codes
    
    Args:
        user_language: User's language preference (e.g., "en", "zh-TW", "zh-CN", "繁體中文", "简体中文")
    
    Returns:
        Google Places API compatible language code
    """
    if not user_language:
        return "zh-HK"  # Default to Traditional Chinese for Hong Kong
    
    # Normalize to lowercase for comparison
    lang_lower = user_language.lower()
    
    # Map various language formats to Google Places API codes
    language_mapping = {
        # English variants
        "en": "en",
        "english": "en",
        "eng": "en",
        
        # Traditional Chinese variants
        "zh-hk": "zh-HK",
        "zh-tw": "zh-TW", 
        "zh_hk": "zh-HK",
        "zh_tw": "zh-TW",
        "traditional": "zh-HK",
        "繁體中文": "zh-HK",
        "繁体中文": "zh-HK",
        "香港中文": "zh-HK",
        
        # Simplified Chinese variants
        "zh-cn": "zh-CN",
        "zh_cn": "zh-CN",
        "simplified": "zh-CN", 
        "简体中文": "zh-CN",
        "简中": "zh-CN",
        "中文": "zh-CN"
    }
    
    # Try exact match first
    if lang_lower in language_mapping:
        return language_mapping[lang_lower]
    
    # Try partial matches for language codes like "zh", "en"
    if lang_lower.startswith("zh"):
        # Default to Traditional Chinese for Hong Kong context
        return "zh-HK"
    elif lang_lower.startswith("en"):
        return "en"
    
    # Default fallback
    return "zh-HK"

def search_google_places_nearby(
    location: str, 
    place_type: str = "toilet", 
    radius: int = 2000,
    language_code: str = "zh-HK"
) -> Dict[str, Any]:
    """
    Search for places using Google Places API Nearby Search (New)
    
    Args:
        location: Coordinates in "lat,lng" format (e.g., "22.3193,114.1694")
        place_type: Type of place to search for
        radius: Search radius in meters (default: 2000m = 2km)
        language_code: Language code for API response (default: "zh-HK")
    
    Returns:
        Dictionary with search results
    """
    try:
        try:
            api_key = APIConfig.get_google_maps_api_key()
        except ValueError as e:
            logger.warning(f"Google Maps API key not configured: {e}")
            return {"success": False, "error": "Google Maps API key not configured"}
        
        # Expect coordinates in "lat,lng" format
        if not location or ',' not in location:
            return {"success": False, "error": "Location must be in 'lat,lng' format"}
        
        location_str = location
        
        # Use new Google Places Nearby Search (New) API
        places_url = "https://places.googleapis.com/v1/places:searchNearby"
        
        # Build request body for new API following the official documentation
        request_body = {
            "maxResultCount": 5,
            "locationRestriction": {
                "circle": {
                    "center": {
                        "latitude": float(location_str.split(',')[0]),
                        "longitude": float(location_str.split(',')[1])
                    },
                    "radius": float(radius)
                }
            },
            "languageCode": language_code,
            "rankPreference": "DISTANCE"  # Rank by distance for closest results first
        }
        
        # Use the facility_type directly as Google Places API type
        # The AI will choose the appropriate type from the tool description
        if place_type:
            request_body["includedTypes"] = [place_type]
        else:
            request_body["includedTypes"] = ["establishment"]
        
        headers = {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': api_key,
            'X-Goog-FieldMask': 'places.displayName,places.location,places.rating,places.currentOpeningHours,places.priceLevel'
        }
        
       
        response = requests.post(places_url, json=request_body, headers=headers, timeout=10)
        data = response.json()
        
       
        
        if response.status_code != 200:
            logger.error(f"Google Places API error: {response.status_code} - {data}")
            return {"success": False, "error": f"Google Places API error: {response.status_code}"}
        
        # Process results from new API format
        places = []
        places_data = data.get('places', [])

        for place in places_data:
            # Extract location coordinates
            location = place.get('location', {})
            lat = location.get('latitude', 0)
            lng = location.get('longitude', 0)
            
            # Extract display name
            display_name = place.get('displayName', {})
            name = display_name.get('text', 'Unknown') if display_name else 'Unknown'
            
            # Extract other fields
            rating = place.get('rating', 0)
            price_level = place.get('priceLevel', 0)
            formatted_address = place.get('formattedAddress', '')
           
            # Calculate distance from center point
            import math
            center_lat = float(location_str.split(',')[0])
            center_lng = float(location_str.split(',')[1])
            
            # Haversine formula for distance calculation
            def calculate_distance(lat1, lon1, lat2, lon2):
                R = 6371000  # Earth's radius in meters
                phi1 = math.radians(lat1)
                phi2 = math.radians(lat2)
                delta_phi = math.radians(lat2 - lat1)
                delta_lambda = math.radians(lon2 - lon1)
                
                a = math.sin(delta_phi/2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda/2)**2
                c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
                
                return R * c
            
            distance_meters = calculate_distance(center_lat, center_lng, lat, lng)
            
            place_info = {
                "id": place.get('id', ''),
                "name": name,
                "position": {
                    "lat": lat,
                    "lng": lng
                },
                "distance": round(distance_meters),  # Distance in meters
                "rating": rating,
                "priceLevel": price_level,
                "category": place_type,
                "address": formatted_address,
                "description": f"Rating: {rating}/5" if rating > 0 else "No rating"
            }
            places.append(place_info)
        
        return {
            "success": True,
            "location": location,
            "search_type": place_type,
            "places": places,
            "count": len(places),
            "ui_action": "show_place_cards"
        }
        
    except Exception as e:
        logger.error(f"Error in Google Places search: {e}")
        return {"success": False, "error": str(e)}

@tool
def search_nearby_facilities_tool(
    location: str = "current location",
    facility_type: str = "convenience_store",
    radius_meters: int = 2000,
    user_lat: float = None,
    user_lng: float = None,
    language: str = "zh-HK"
) -> str:
    """
    PRIMARY TOOL for finding ANY business, facility, or commercial establishment using Google Places API.
    Use this for ALL business/facility searches by specifying the appropriate Google Places type.
    
    Available facility_type options (use these exact values):
    - "convenience_store" - 7-Eleven, Circle K, convenience stores
    - "cafe" - Starbucks, coffee shops, cafes
    - "restaurant" - McDonald's, KFC, 大家樂, restaurants, fast food
    - "gas_station" - Petrol stations, gas stations
    - "hospital" - Hospitals, medical centers
    - "pharmacy" - Pharmacies, drug stores, 藥房
    - "atm" - ATMs, cash machines
    - "bank" - Banks, financial institutions
    - "supermarket" - Supermarkets, grocery stores
    - "shopping_mall" - Shopping centers, malls
    - "subway_station" - MTR stations, subway stations
    - "bus_station" - Bus stops, bus stations
    - "tourist_attraction" - Tourist spots, attractions
    - "lodging" - Hotels, accommodations
    - "establishment" - General businesses (use when unsure)
    
    Args:
        location: Use "current location" for user's GPS location, or coordinates in "lat,lng" format
        facility_type: Google Places type from the list above (e.g., "convenience_store", "cafe", "restaurant")
        radius_meters: Search radius in meters (default: 2000m = 2km)
        user_lat: User's latitude (required when location="current location")
        user_lng: User's longitude (required when location="current location")
        language: Language code for results ("en" for English, "zh-HK" for Traditional Chinese, "zh-CN" for Simplified Chinese)
    
    Returns:
        JSON string with structured facility results that will be displayed as place cards
    """
    logger.info(f"🔧 Searching for {facility_type} near {location} within {radius_meters}m")
    
    # Map user language to Google Places API language code
    google_language_code = get_google_places_language_code(language)
   
    
    try:
        # Handle current location with user coordinates
        if location == "current location" and user_lat is not None and user_lng is not None:
            location_str = f"{user_lat},{user_lng}"
           
        else:
            # For other location formats, pass to the helper function
            result = search_google_places_nearby(location, facility_type, radius_meters, google_language_code)
            return json.dumps(result, ensure_ascii=False, indent=2)
        
        # Use the helper function for consistent API calls
        result = search_google_places_nearby(location_str, facility_type, radius_meters, google_language_code)
        
        # Create localized message based on language
        count = result.get('count', 0)
        if language.startswith('zh'):
            result["message"] = f"找到了 {count} 個附近的{facility_type}設施。"
        else:
            result["message"] = f"Found {count} nearby {facility_type} facilities."
        
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in search_nearby_facilities_tool: {e}")
        # Create localized error message
        if language.startswith('zh'):
            error_message = f"搜索{facility_type}設施時發生錯誤，請稍後再試。"
        else:
            error_message = f"Error searching for {facility_type} facilities. Please try again later."
            
        error_result = {
            "success": False,
            "error": str(e),
            "message": error_message
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)
