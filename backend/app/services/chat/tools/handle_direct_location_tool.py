"""
Tool for handling direct location coordinates from frontend GPS
"""
import json
import logging
from typing import Dict, Any, Optional
from langchain.tools import tool

logger = logging.getLogger(__name__)

@tool
def handle_direct_location_tool(
    coordinates: str,
    destination: str,
    transportation_method: str = "any"
) -> str:
    """
    Handle direct location coordinates provided by the user (from GPS).
    
    Args:
        coordinates: Location coordinates in format "lat, lng" (e.g., "22.2819, 114.1556")
        destination: The destination they want to go to
        transportation_method: Preferred transportation method (driving, walking, transit, any)
    
    Returns:
        JSON string with route data and next steps
    """
    try:
        logger.info(f"📍 Handling direct location coordinates: {coordinates} for destination: {destination}")
        
        # Parse coordinates
        try:
            lat_str, lng_str = coordinates.split(',')
            lat = float(lat_str.strip())
            lng = float(lng_str.strip())
        except (ValueError, AttributeError) as e:
            logger.error(f"❌ Error parsing coordinates '{coordinates}': {e}")
            return json.dumps({
                "success": False,
                "error": "Invalid coordinates format",
                "message": "I couldn't parse the location coordinates. Please try again or specify a custom starting location."
            })
        
        # Validate coordinates (basic Hong Kong bounds check)
        if not (22.0 <= lat <= 23.0 or 113.0 <= lng <= 115.0):
            logger.warning(f"⚠️ Coordinates {lat}, {lng} seem outside Hong Kong bounds")
        
        user_location = {"lat": lat, "lng": lng}
        
        # Import geocoding function to get destination coordinates
        from .location_permission_tool import geocode_place
        
        # Geocode the destination
        destination_coords = geocode_place(destination)
        
        if not destination_coords:
            return json.dumps({
                "success": False,
                "action": "geocoding_failed",
                "message": f"I couldn't find the destination '{destination}'. Please try a different destination name.",
                "user_location": user_location,
                "metadata": {
                    "next_step": "retry_destination"
                }
            })
        
        # Calculate distance using Routes API
        try:
            import sys
            import os
            sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
            from app.routes.location_permission import calculate_distance
            distance_km = calculate_distance(user_location, destination_coords)
        except Exception as e:
            logger.error(f"Error calculating distance: {e}")
            distance_km = 0.0
        
        # Check if location might be IP-based (low accuracy)
        hk_ip_range_lat = 22.25 <= lat <= 22.30
        hk_ip_range_lng = 114.15 <= lng <= 114.20
        
        if hk_ip_range_lat and hk_ip_range_lng:
            location_warning = "⚠️ Note: The location detected appears to be IP-based rather than GPS. For more accurate distance calculations and route planning, please enable GPS location services on your device and try again."
        else:
            location_warning = ""
        
        # Prepare route data for map display
        coordinates_list = [user_location, destination_coords]
        waypoints = [{"lat": coord["lat"], "lng": coord["lng"]} for coord in coordinates_list]
        
        # Map transportation method to user-friendly text
        method_text = {
            "driving": "by car",
            "walking": "on foot", 
            "transit": "by public transport",
            "any": "by any method"
        }.get(transportation_method, "by any method")
        
        result = {
            "success": True,
            "permission_granted": True,
            "message": f"Perfect! I have your current location and the destination coordinates. The distance is approximately {distance_km:.1f} km. Let me generate personalized route recommendations {method_text} based on your preferences and current conditions.{location_warning}",
            "action": "generate_route_recommendations",
            "route_data": {
                "user_location": user_location,
                "destination": destination_coords,
                "distance_km": distance_km,
                "waypoints": waypoints,
                "transportation_method": transportation_method
            },
            "user_location": user_location,
            "destination": destination_coords,
            "transportation_method": transportation_method,
            "can_show_route": True,
            "next_step": "The AI will now generate route recommendations using the generate_route_recommendations_tool"
        }
        
        logger.info(f"📍 Direct location handled successfully: {distance_km:.1f} km route prepared")
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error handling direct location: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error processing your location. Please try again."
        })

@tool
def handle_location_with_coordinates_tool(
    user_message: str,
    destination: str
) -> str:
    """
    Parse user message that contains location coordinates and handle route planning.
    
    Args:
        user_message: User message that should contain coordinates (e.g., "Use my current location: 22.2819, 114.1556")
        destination: The destination they want to go to
    
    Returns:
        JSON string with route data and next steps
    """
    try:
        logger.info(f"📍 Parsing location from message: {user_message}")
        
        # Extract coordinates and transportation method from message
        # Look for patterns like "22.2819, 114.1556" or "lat: 22.2819, lng: 114.1556"
        import re
        
        # Pattern 1: "lat, lng" format
        coord_pattern1 = r'(-?\d+\.?\d*),\s*(-?\d+\.?\d*)'
        match1 = re.search(coord_pattern1, user_message)
        
        # Pattern 2: "lat: X, lng: Y" format
        coord_pattern2 = r'lat:\s*(-?\d+\.?\d*),\s*lng:\s*(-?\d+\.?\d*)'
        match2 = re.search(coord_pattern2, user_message)
        
        if match1:
            lat_str, lng_str = match1.groups()
            coordinates = f"{lat_str}, {lng_str}"
        elif match2:
            lat_str, lng_str = match2.groups()
            coordinates = f"{lat_str}, {lng_str}"
        else:
            logger.warning(f"⚠️ No coordinates found in message: {user_message}")
            return json.dumps({
                "success": False,
                "action": "no_coordinates_found",
                "message": "I couldn't find location coordinates in your message. Please try clicking the GPS button again or specify a custom starting location.",
                "metadata": {
                    "next_step": "retry_location"
                }
            })
        
        # Extract transportation method from message
        transportation_method = "any"  # default
        method_pattern = r'preferred method:\s*(\w+)'
        method_match = re.search(method_pattern, user_message)
        if method_match:
            transportation_method = method_match.group(1)
            logger.info(f"📍 Transportation method extracted: {transportation_method}")
        
        # Use the direct location tool
        return handle_direct_location_tool.invoke({
            "coordinates": coordinates,
            "destination": destination,
            "transportation_method": transportation_method
        })
        
    except Exception as e:
        logger.error(f"❌ Error parsing location from message: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error processing your location message. Please try again."
        })
