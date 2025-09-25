"""
Location Permission Tool for AI Assistant
Handles user location permission responses and location data
"""

import json
import logging
from typing import Dict, List, Optional, Any
from langchain.tools import tool

logger = logging.getLogger(__name__)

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
            
            result = {
                "success": True,
                "permission_granted": True,
                "message": "Great! I have your location and can now calculate the route.",
                "action": "calculate_route",
                "waypoints": waypoints,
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

@tool
def request_location_permission_tool(
    destination: Dict[str, float],
    reason: str = "route calculation"
) -> str:
    """
    Request location permission from user for route calculation.
    
    Args:
        destination: Destination location {"lat": 22.2819, "lng": 114.1556}
        reason: Reason for requesting location (e.g., "route calculation", "nearby search")
    
    Returns:
        JSON string with location permission request
    """
    try:
        logger.info(f"📍 Requesting location permission for {reason}")
        
        result = {
            "success": False,
            "intervention_required": True,
            "intervention_type": "location_permission",
            "message": f"I need your current location to {reason}. Please allow location access in your browser.",
            "action": "request_location_permission",
            "destination": destination,
            "reason": reason,
            "instructions": [
                "Click 'Allow' when your browser asks for location permission",
                "Make sure location services are enabled on your device",
                "If you deny permission, I can still show you the destination on the map"
            ]
        }
        
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error requesting location permission: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error requesting location permission. Please try again."
        })
