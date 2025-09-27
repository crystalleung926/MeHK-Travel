"""
Location Permission Tool for AI Assistant
Handles user location permission responses and location data
"""

import json
import logging
import requests
import os
from typing import Dict, List, Optional, Any
from langchain.tools import tool

logger = logging.getLogger(__name__)

def geocode_place(place_name: str) -> Optional[Dict[str, float]]:
    """Geocode a place name to coordinates using Google Geocoding API"""
    try:
        api_key = os.getenv('GOOGLE_MAPS_API_KEY') or os.getenv('GOOGLE_API_KEY')
        if not api_key:
            logger.error("Google Maps API key not found for geocoding")
            return None
        
        # Add Hong Kong context to improve accuracy
        query = f"{place_name}, Hong Kong"
        
        url = "https://maps.googleapis.com/maps/api/geocode/json"
        params = {
            'address': query,
            'key': api_key,
            'region': 'hk'  # Bias results to Hong Kong
        }
        
        response = requests.get(url, params=params, timeout=10)
        data = response.json()
        
        if data['status'] == 'OK' and data['results']:
            location = data['results'][0]['geometry']['location']
            coordinates = {
                'lat': location['lat'],
                'lng': location['lng']
            }
            logger.info(f"📍 Geocoded '{place_name}' to: {coordinates}")
            return coordinates
        else:
            logger.error(f"Geocoding failed for '{place_name}': {data.get('error_message', 'Unknown error')}")
            return None
            
    except Exception as e:
        logger.error(f"Error geocoding '{place_name}': {e}")
        return None


@tool
def handle_location_permission_tool(
    permission_granted: bool,
    user_location: Optional[Dict[str, float]] = None,
    destination: Optional[Dict[str, float]] = None,
    error_message: Optional[str] = None
) -> str:
    """
    Handle user's response to location permission request.
    
    Args:
        permission_granted: Whether user granted location permission
        user_location: User's current location {"lat": 22.2819, "lng": 114.1556} (if permission granted)
        destination: Destination location for route calculation
        error_message: Error message if permission denied or location unavailable
    
    Returns:
        JSON string with location handling result
    """
    try:
        logger.info(f"📍 Handling location permission: granted={permission_granted}")
        logger.info(f"📍 User location: {user_location}")
        logger.info(f"📍 Destination: {destination}")
        
        if not permission_granted:
            # Permission denied - still show destination on map
            result = {
                "success": False,
                "permission_granted": False,
                "message": "Location permission denied. I can still show you the destination on the map, but I cannot calculate a route without your current location.",
                "action": "show_destination_only",
                "destination": destination,
                "can_show_route": False
            }
        elif not user_location:
            # Permission granted but no location data
            result = {
                "success": False,
                "permission_granted": True,
                "error": "Location permission granted but location data unavailable",
                "message": "I have permission to access your location, but I couldn't get your current coordinates. Please try again or check your browser settings.",
                "action": "retry_location_request",
                "destination": destination
            }
        elif not destination:
            # Location available but no destination
            result = {
                "success": False,
                "permission_granted": True,
                "error": "User location available but no destination provided",
                "message": "I have your location, but I need to know where you want to go. Please specify your destination.",
                "action": "request_destination",
                "user_location": user_location
            }
        else:
            # Both location and destination available - calculate route
            coordinates = [user_location, destination]
            waypoints = [{"lat": coord["lat"], "lng": coord["lng"]} for coord in coordinates]
            
            # Calculate distance for context
            try:
                from ...routes.location_permission import calculate_distance
                distance_km = calculate_distance(user_location, destination)
            except Exception as e:
                logger.error(f"Error calculating distance: {e}")
                distance_km = 0.0
            
            # Check if location might be IP-based (low accuracy)
            # Hong Kong coordinates around 22.25-22.30, 114.15-114.20 are common IP-based locations
            hk_ip_range_lat = 22.25 <= user_location['lat'] <= 22.30
            hk_ip_range_lng = 114.15 <= user_location['lng'] <= 114.20
            
            if hk_ip_range_lat and hk_ip_range_lng:
                location_warning = "⚠️ Note: The location detected appears to be IP-based rather than GPS. For more accurate distance calculations and route planning, please enable GPS location services on your device and try again."
            else:
                location_warning = ""
            
            result = {
                "success": True,
                "permission_granted": True,
                "message": f"Perfect! I have your location and the destination coordinates. The distance is approximately {distance_km:.1f} km. I can show you the route and provide personalized recommendations on how to get there based on your preferences and current conditions. Click the button below to display the route on the map, and I'll be happy to suggest the best transportation options for you!{location_warning}",
                "action": "show_route_button",
                "route_data": {
                    "user_location": user_location,
                    "destination": destination,
                    "distance_km": distance_km,
                    "waypoints": waypoints
                },
                "user_location": user_location,
                "destination": destination,
                "can_show_route": True
            }
        
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error handling location permission: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error processing location permission. Please try again."
        })

