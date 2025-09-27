"""
Tool for generating structured route recommendations
"""
import json
import logging
import requests
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from langchain.tools import tool
from app.config.api_config import APIConfig

logger = logging.getLogger(__name__)

@tool
def generate_route_recommendations_tool(
    user_location: str,
    destination: str,
    transportation_method: str = "any",
    distance_km: float = 0.0
) -> str:
    """
    Generate structured route recommendations based on user location and destination.
    
    Args:
        user_location: User's current location coordinates as "lat, lng"
        destination: Destination name or coordinates
        transportation_method: Preferred transportation method (driving, walking, transit, any)
        distance_km: Distance in kilometers
    
    Returns:
        JSON string with structured route recommendations
    """
    
    logger.info(f"🚀 generate_route_recommendations_tool called with: {user_location}, {destination}, {transportation_method}, {distance_km}")
    
    try:
        logger.info(f"🗺️ Generating route recommendations for {destination} ({distance_km:.1f} km)")
        
        # Parse user location
        try:
            lat_str, lng_str = user_location.split(',')
            user_lat = float(lat_str.strip())
            user_lng = float(lng_str.strip())
        except (ValueError, AttributeError) as e:
            logger.error(f"❌ Error parsing user location '{user_location}': {e}")
            return json.dumps({
                "success": False,
                "error": "Invalid user location format"
            })
        
        # First, geocode the destination to get proper coordinates
        from .location_permission_tool import geocode_place
        destination_coords = geocode_place(destination)
        logger.info(f"🗺️ Destination coordinates: {destination_coords}")
        if not destination_coords:
            logger.warning(f"Could not geocode destination '{destination}', using fallback coordinates")
            destination_coords = {"lat": user_lat + 0.01, "lng": user_lng + 0.01}
        
        logger.info(f"📍 Destination coordinates: {destination_coords}")
        logger.info(f"📍 User coordinates: {user_lat}, {user_lng}")
        
        # Generate route recommendations using Google Routes API
        recommendations = _generate_route_recommendations(
            user_lat, user_lng, destination, distance_km, destination_coords, transportation_method
        )
        
        result = {
            "success": True,
            "action": "show_route_recommendations",
            "ui_action": "show_route_cards",
            "recommendations": recommendations,
            "metadata": {
                "total_recommendations": len(recommendations),
                "user_location": {"lat": user_lat, "lng": user_lng},
                "destination": destination,
                "transportation_method": transportation_method,
                "distance_km": distance_km
            }
        }
        
        logger.info(f"🗺️ Generated {len(recommendations)} route recommendations")
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error generating route recommendations: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error generating route recommendations"
        })

def _generate_route_recommendations(
    user_lat: float, user_lng: float, destination: str, distance_km: float, destination_coords: Dict[str, float], transportation_method: str
) -> List[Dict[str, Any]]:
    """Generate route recommendations using Google Routes API - return exactly what Google provides"""
    
    recommendations = []
    # Use Hong Kong local time for user-facing step times
    now = datetime.now(ZoneInfo('Asia/Hong_Kong'))
    
    # Determine modes to try
    modes_to_try: List[str]
    pref = (transportation_method or "any").lower()
    if pref == "transit":
        modes_to_try = ["TRANSIT"]
    elif pref == "driving":
        modes_to_try = ["DRIVE"]
    elif pref == "walking":
        modes_to_try = ["WALK"]
    elif pref == "bicycle":
        modes_to_try = ["BICYCLE"]
    elif pref == "two_wheeler":
        modes_to_try = ["TWO_WHEELER"]
    else:
        # Try multiple in order for 'any'
        modes_to_try = ["TRANSIT", "DRIVE", "WALK"]

    # Try modes in order and collect successful ones
    logger.info(f"🧭 Route generation: trying modes {modes_to_try} for '{destination}' ({distance_km:.1f} km)")
    for mode in modes_to_try:
        try:
            recommendation = _generate_single_route_recommendation(
                user_lat, user_lng, destination, distance_km, destination_coords, mode, now
            )
            if recommendation:
                recommendations.append(recommendation)
                logger.info(f"✅ {mode} produced a route")
            else:
                logger.info(f"ℹ️ {mode} returned no route")
        except Exception as e:
            logger.error(f"Error generating {mode} recommendation: {e}")
    
    return recommendations


def _generate_single_route_recommendation(
    user_lat: float, user_lng: float, destination: str, distance_km: float, destination_coords: Dict[str, float], travel_mode: str, now: datetime
) -> Dict[str, Any]:
    """Generate a single route recommendation using Google Routes API"""
    
    try:
        api_key = APIConfig.get_google_maps_api_key()
    except ValueError as e:
        logger.error(f"Google Maps API key not configured: {e}")
        return None
    
    url = "https://routes.googleapis.com/directions/v2:computeRoutes"
    # Build field mask as per Google docs; include transit fields only for TRANSIT
    base_mask = (
        "routes.distanceMeters,"
        "routes.duration,"
        "routes.polyline.encodedPolyline,"
        "routes.legs.distanceMeters,"
        "routes.legs.duration,"
        "routes.legs.steps.distanceMeters,"
        "routes.legs.steps.staticDuration,"
        "routes.legs.steps.navigationInstruction,"
        "routes.legs.steps.travelMode"
    )
    transit_extra = (
        ",routes.legs.steps.transitDetails,"
        "routes.legs.steps.transitDetails.stopCount,"
        "routes.legs.steps.transitDetails.departureStop,"
        "routes.legs.steps.transitDetails.arrivalStop,"
        "routes.legs.steps.transitDetails.stopDetails"
    )
    field_mask = "".join(base_mask) + ("".join(transit_extra) if travel_mode == "TRANSIT" else "")

    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": api_key,
        "X-Goog-FieldMask": field_mask
    }
    
    # Calculate departure time (2 minutes from now), convert to UTC for API
    departure_time_local = now + timedelta(minutes=2)
    departure_time = departure_time_local.astimezone(ZoneInfo('UTC'))
    
    body = {
        "origin": {
            "location": {
                "latLng": {
                    "latitude": user_lat,
                    "longitude": user_lng
                }
            }
        },
        "destination": {
            "location": {
                "latLng": {
                    "latitude": destination_coords["lat"],
                    "longitude": destination_coords["lng"]
                }
            }
        },
        "travelMode": travel_mode,
        "departureTime": departure_time.isoformat().replace("+00:00", "Z")
    }
    
    # Add mode-specific preferences
    # Request alternatives for better UX
    body["computeAlternativeRoutes"] = True

    if travel_mode == "DRIVE":
        body["routingPreference"] = "TRAFFIC_AWARE"
    
    logger.info(f"🗺️ Google Routes API request for {travel_mode}: {json.dumps(body, indent=2)}")
    
    response = requests.post(url, headers=headers, json=body, timeout=10)
    
    if response.status_code == 200:
        data = response.json()
        if 'routes' in data and data['routes']:
            return _parse_routes_api_response(data['routes'][0], user_lat, user_lng, destination, departure_time, destination_coords, travel_mode)
    
    logger.error(f"Routes API returned status {response.status_code} for {travel_mode}")
    logger.error(f"Routes API error response: {response.text}")
    return None


def _generate_transit_recommendation(
    user_lat: float, user_lng: float, destination: str, distance_km: float, now: datetime, destination_coords: Dict[str, float]
) -> Dict[str, Any]:
    """Generate public transport route recommendation using Google Routes API"""
    
    logger.info(f"🚌 Transit function called with destination_coords: {destination_coords}")
    logger.info(f"🚌 Type of destination_coords: {type(destination_coords)}")
    
    try:
        # Use Google Routes API to get real transit data
        import requests
        
        try:
            api_key = APIConfig.get_google_maps_api_key()
        except ValueError as e:
            logger.error(f"Google Maps API key not configured: {e}")
            return {
                "id": f"transit_error_{int(now.timestamp())}",
                "departureCountdownMinutes": 0,
                "totalTravelTimeMinutes": 0,
                "estimatedArrivalTime": "N/A",
                "routeSummaryIcons": ["error"],
                "steps": [{
                    "id": "error",
                    "type": "error",
                    "startTime": now.strftime("%H:%M"),
                    "locationName": "Error",
                    "durationMinutes": 0,
                    "details": {
                        "error": "Google Maps API key not configured"
                    },
                    "status": "error"
                }],
                "ticketPrice": None,
                "mapData": {
                    "startCoordinates": {"lat": user_lat, "lng": user_lng},
                    "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": destination_coords["lat"], "lng": destination_coords["lng"]}]
                },
                "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
                "type": "transit",
                "priority": 999
            }
        
        # Prepare Routes API request
        departure_time = now + timedelta(minutes=8)
        
        url = "https://routes.googleapis.com/directions/v2:computeRoutes"
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps,routes.legs.duration,routes.legs.distanceMeters,routes.legs.steps.transitDetails"
        }
        
        body = {
            "origin": {
                "location": {
                    "latLng": {
                        "latitude": user_lat,
                        "longitude": user_lng
                    }
                }
            },
            "destination": {
                "location": {
                    "latLng": {
                        "latitude": destination_coords["lat"],
                        "longitude": destination_coords["lng"]
                    }
                }
            },
            "travelMode": "TRANSIT",
            "departureTime": departure_time.isoformat() + "Z",
            "transitPreferences": {
                "allowedTravelModes": ["BUS", "SUBWAY", "TRAIN", "LIGHT_RAIL", "RAIL"],
                "routingPreference": "LESS_WALKING"
            }
        }
        
        logger.info(f"🗺️ Google Routes API request body: {json.dumps(body, indent=2)}")
        response = requests.post(url, headers=headers, json=body, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if 'routes' in data and data['routes']:
                return _parse_routes_api_response(data['routes'][0], user_lat, user_lng, destination, departure_time, destination_coords)
        
        logger.error(f"Routes API returned status {response.status_code}")
        logger.error(f"Routes API error response: {response.text}")
        return {
            "id": f"transit_api_error_{int(now.timestamp())}",
            "departureCountdownMinutes": 0,
            "totalTravelTimeMinutes": 0,
            "estimatedArrivalTime": "N/A",
            "routeSummaryIcons": ["error"],
            "steps": [{
                "id": "api_error",
                "type": "error",
                "startTime": now.strftime("%H:%M"),
                "locationName": "API Error",
                "durationMinutes": 0,
                "details": {
                    "error": f"Google Routes API error: {response.status_code}"
                },
                "status": "error"
            }],
            "ticketPrice": None,
            "mapData": {
                "startCoordinates": {"lat": user_lat, "lng": user_lng},
                "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
            },
            "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
            "type": "transit",
            "priority": 999
        }
        
    except Exception as e:
        logger.error(f"Error calling Routes API: {e}")
        return {
            "id": f"transit_exception_{int(now.timestamp())}",
            "departureCountdownMinutes": 0,
            "totalTravelTimeMinutes": 0,
            "estimatedArrivalTime": "N/A",
            "routeSummaryIcons": ["error"],
            "steps": [{
                "id": "exception_error",
                "type": "error",
                "startTime": now.strftime("%H:%M"),
                "locationName": "Exception Error",
                "durationMinutes": 0,
                "details": {
                    "error": f"Routes API exception: {str(e)}"
                },
                "status": "error"
            }],
            "ticketPrice": None,
            "mapData": {
                "startCoordinates": {"lat": user_lat, "lng": user_lng},
                "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
            },
            "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
            "type": "transit",
            "priority": 999
        }

def _parse_routes_api_response(route_data: Dict[str, Any], user_lat: float, user_lng: float, destination: str, departure_time: datetime, destination_coords: Dict[str, float], travel_mode: str) -> Dict[str, Any]:
    """Parse Google Routes API response into our recommendation format"""
    
    # Extract route information
    duration_value = route_data.get('duration', '0s')
    # duration is returned like "3420s"
    duration_seconds = int(str(duration_value).rstrip('s')) if isinstance(duration_value, str) else int(duration_value)
    duration_minutes = duration_seconds // 60
    # Convert API departure_time (UTC) back to HK time for display
    try:
      departure_local = departure_time.astimezone(ZoneInfo('Asia/Hong_Kong'))
    except Exception:
      departure_local = departure_time
    arrival_time = departure_local + timedelta(minutes=duration_minutes)
    
    # Parse steps from route legs
    steps = []
    current_time = departure_local
    
    for leg in route_data.get('legs', []):
        for step in leg.get('steps', []):
            # staticDuration is provided for steps
            step_static_duration = step.get('staticDuration', '0s')
            step_duration_seconds = int(str(step_static_duration).rstrip('s')) if isinstance(step_static_duration, str) else int(step_static_duration or 0)
            step_duration_minutes = step_duration_seconds // 60
            
            # Determine step type
            step_type = "walk"
            travel_mode_value = str(step.get('travelMode', '')).upper()
            if travel_mode_value == "WALK":
                step_type = "walk"
            elif travel_mode_value == "DRIVE":
                step_type = "drive"
            elif travel_mode_value == "BICYCLE":
                step_type = "bicycle"
            elif travel_mode_value == "TWO_WHEELER":
                step_type = "two_wheeler"
            elif travel_mode_value == "TRANSIT" or 'transitDetails' in step:
                # Inspect transit details to refine type
                transit_details = step.get('transitDetails', {})
                vehicle_type = (
                    transit_details.get('line', {}).get('vehicle', {}).get('type')
                    or transit_details.get('transitLine', {}).get('vehicle', {}).get('type')
                    or ''
                )
                vehicle_type_lower = str(vehicle_type).lower()
                if 'bus' in vehicle_type_lower:
                    step_type = "bus"
                elif 'subway' in vehicle_type_lower or 'metro' in vehicle_type_lower:
                    step_type = "train"
                elif 'train' in vehicle_type_lower or 'rail' in vehicle_type_lower:
                    step_type = "train"
                else:
                    step_type = "transit"
            
            # Extract step details
            step_info = {
                "id": f"step_{len(steps)}",
                "type": step_type,
                "startTime": current_time.strftime("%H:%M"),
                "locationName": step.get('transitDetails', {}).get('headsign')
                               or step.get('navigationInstruction', {}).get('instructions')
                               or ("Walk" if step_type == "walk" else "Transit step"),
                "durationMinutes": step_duration_minutes,
                "status": "upcoming"
            }
            
            # Add transit-specific details
            if 'transitDetails' in step:
                transit = step['transitDetails']
                line_info = transit.get('line') or transit.get('transitLine') or {}
                line_short_name = line_info.get('shortName') or line_info.get('name') or ''
                num_stops = transit.get('numStops') or transit.get('stopCount') or 0
                departure_stop = (
                    (transit.get('departureStop') or {}).get('name')
                )
                arrival_stop = (
                    (transit.get('arrivalStop') or {}).get('name')
                )
                intermediate_stops: List[str] = []
                for s in (transit.get('stopDetails') or []):
                    name = (s.get('stop') or {}).get('name')
                    if name:
                        intermediate_stops.append(name)
                step_info["details"] = {
                    "lineIdentifier": line_short_name,
                    "directionOrDestination": f"→ {transit.get('headsign', arrival_stop or destination)}",
                    "numberOfStops": num_stops,
                    "departureStop": departure_stop,
                    "arrivalStop": arrival_stop,
                    "stops": intermediate_stops,
                    "isExpandable": True
                }
            else:
                # Walking step
                distance_meters = step.get('distanceMeters') or 0
                step_info["details"] = {
                    "distanceMeters": int(distance_meters),
                    "directionOrDestination": step.get('navigationInstruction', {}).get('instructions', '')
                }
            
            steps.append(step_info)
            current_time += timedelta(minutes=step_duration_minutes)
    
    # Add destination step
    steps.append({
        "id": "destination",
        "type": "destination",
        "startTime": arrival_time.strftime("%H:%M"),
        "locationName": destination,
        "status": "upcoming"
    })
    
    # Generate route summary icons
    route_icons = []
    for step in steps:
        if step["type"] == "walk":
            route_icons.append("walk")
        elif step["type"] == "bus":
            route_icons.append("bus")
        elif step["type"] == "train":
            route_icons.append("train")
    route_icons.append("destination")
    
    return {
        "id": f"transit_{int(departure_time.timestamp())}",
        "departureCountdownMinutes": 8,
        "totalTravelTimeMinutes": duration_minutes,
        "estimatedArrivalTime": arrival_time.strftime("%H:%M"),
        "routeSummaryIcons": route_icons,
        "steps": steps,
        "ticketPrice": None,
        "mapData": {
            "startCoordinates": {"lat": user_lat, "lng": user_lng},
            "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
            "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": destination_coords["lat"], "lng": destination_coords["lng"]}]
        },
        "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
        "type": travel_mode.lower(),
        "priority": 1
    }


def _generate_driving_recommendation(
    user_lat: float, user_lng: float, destination: str, distance_km: float, now: datetime, destination_coords: Dict[str, float]
) -> Dict[str, Any]:
    """Generate driving route recommendation using Google Routes API"""
    
    try:
        # Use Google Routes API to get real driving data
        import requests
        
        try:
            api_key = APIConfig.get_google_maps_api_key()
        except ValueError as e:
            logger.error(f"Google Maps API key not configured: {e}")
            return {
                "id": f"driving_error_{int(now.timestamp())}",
                "departureCountdownMinutes": 0,
                "totalTravelTimeMinutes": 0,
                "estimatedArrivalTime": "N/A",
                "routeSummaryIcons": ["error"],
                "steps": [{
                    "id": "error",
                    "type": "error",
                    "startTime": now.strftime("%H:%M"),
                    "locationName": "Error",
                    "durationMinutes": 0,
                    "details": {
                        "error": "Google Maps API key not configured"
                    },
                    "status": "error"
                }],
                "ticketPrice": None,
                "mapData": {
                    "startCoordinates": {"lat": user_lat, "lng": user_lng},
                    "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
                },
                "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
                "type": "driving",
                "priority": 999
            }
        
        # Prepare Routes API request
        departure_time = now + timedelta(minutes=5)
        
        url = "https://routes.googleapis.com/directions/v2:computeRoutes"
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps,routes.legs.duration,routes.legs.distanceMeters,routes.legs.steps.transitDetails"
        }
        
        body = {
            "origin": {
                "location": {
                    "latLng": {
                        "latitude": user_lat,
                        "longitude": user_lng
                    }
                }
            },
            "destination": {
                "location": {
                    "latLng": {
                        "latitude": destination_coords["lat"],
                        "longitude": destination_coords["lng"]
                    }
                }
            },
            "travelMode": "DRIVE",
            "routingPreference": "TRAFFIC_AWARE",
            "departureTime": departure_time.isoformat() + "Z"
        }
        
        response = requests.post(url, headers=headers, json=body, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if 'routes' in data and data['routes']:
                return _parse_driving_routes_api_response(data['routes'][0], user_lat, user_lng, destination, departure_time)
        
        logger.error(f"Routes API returned status {response.status_code}")
        return {
            "id": f"driving_api_error_{int(now.timestamp())}",
            "departureCountdownMinutes": 0,
            "totalTravelTimeMinutes": 0,
            "estimatedArrivalTime": "N/A",
            "routeSummaryIcons": ["error"],
            "steps": [{
                "id": "api_error",
                "type": "error",
                "startTime": now.strftime("%H:%M"),
                "locationName": "API Error",
                "durationMinutes": 0,
                "details": {
                    "error": f"Google Routes API error: {response.status_code}"
                },
                "status": "error"
            }],
            "ticketPrice": None,
            "mapData": {
                "startCoordinates": {"lat": user_lat, "lng": user_lng},
                "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
            },
            "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
            "type": "driving",
            "priority": 999
        }
        
    except Exception as e:
        logger.error(f"Error calling Routes API for driving: {e}")
        return {
            "id": f"driving_exception_{int(now.timestamp())}",
            "departureCountdownMinutes": 0,
            "totalTravelTimeMinutes": 0,
            "estimatedArrivalTime": "N/A",
            "routeSummaryIcons": ["error"],
            "steps": [{
                "id": "exception_error",
                "type": "error",
                "startTime": now.strftime("%H:%M"),
                "locationName": "Exception Error",
                "durationMinutes": 0,
                "details": {
                    "error": f"Routes API exception: {str(e)}"
                },
                "status": "error"
            }],
            "ticketPrice": None,
            "mapData": {
                "startCoordinates": {"lat": user_lat, "lng": user_lng},
                "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
            },
            "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
            "type": "driving",
            "priority": 999
        }

def _parse_driving_routes_api_response(route_data: Dict[str, Any], user_lat: float, user_lng: float, destination: str, departure_time: datetime) -> Dict[str, Any]:
    """Parse Google Routes API response for driving into our recommendation format"""
    
    # Extract route information
    duration_seconds = int(route_data.get('duration', '0s').rstrip('s'))
    duration_minutes = duration_seconds // 60
    arrival_time = departure_time + timedelta(minutes=duration_minutes)
    
    # For driving, we'll create a simplified step structure
    steps = [
        {
            "id": "drive_start",
            "type": "walk",
            "startTime": departure_time.strftime("%H:%M"),
            "locationName": "Current Location",
            "durationMinutes": 2,
            "details": {
                "distanceMeters": 100,
                "directionOrDestination": "to parking"
            },
            "status": "upcoming"
        },
        {
            "id": "drive_main",
            "type": "bus",  # Using bus icon for car
            "startTime": (departure_time + timedelta(minutes=2)).strftime("%H:%M"),
            "locationName": "Start Driving",
            "durationMinutes": duration_minutes - 4,
            "details": {
                "lineIdentifier": "Car",
                "directionOrDestination": f"→ {destination}",
                "distanceMeters": int(route_data.get('distanceMeters', 0))
            },
            "status": "upcoming"
        },
        {
            "id": "drive_destination",
            "type": "destination",
            "startTime": arrival_time.strftime("%H:%M"),
            "locationName": destination,
            "status": "upcoming"
        }
    ]
    
    return {
        "id": f"driving_{int(departure_time.timestamp())}",
        "departureCountdownMinutes": 5,
        "totalTravelTimeMinutes": duration_minutes,
        "estimatedArrivalTime": arrival_time.strftime("%H:%M"),
        "routeSummaryIcons": ["walk", "bus", "destination"],
        "steps": steps,
        "mapData": {
            "startCoordinates": {"lat": user_lat, "lng": user_lng},
            "endCoordinates": {"lat": user_lat + 0.01, "lng": user_lng + 0.01},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
        },
        "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
        "type": "driving",
        "priority": 2
    }


def _generate_walking_recommendation(
    user_lat: float, user_lng: float, destination: str, distance_km: float, now: datetime, destination_coords: Dict[str, float]
) -> Dict[str, Any]:
    """Generate walking route recommendation using Google Routes API"""
    
    try:
        # Use Google Routes API to get real walking data
        import requests
        
        try:
            api_key = APIConfig.get_google_maps_api_key()
        except ValueError as e:
            logger.error(f"Google Maps API key not configured: {e}")
            return {
                "id": f"walking_error_{int(now.timestamp())}",
                "departureCountdownMinutes": 0,
                "totalTravelTimeMinutes": 0,
                "estimatedArrivalTime": "N/A",
                "routeSummaryIcons": ["error"],
                "steps": [{
                    "id": "error",
                    "type": "error",
                    "startTime": now.strftime("%H:%M"),
                    "locationName": "Error",
                    "durationMinutes": 0,
                    "details": {
                        "error": "Google Maps API key not configured"
                    },
                    "status": "error"
                }],
                "ticketPrice": None,
                "mapData": {
                    "startCoordinates": {"lat": user_lat, "lng": user_lng},
                    "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
                },
                "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
                "type": "walking",
                "priority": 999
            }
        
        # Prepare Routes API request
        departure_time = now + timedelta(minutes=2)
        
        url = "https://routes.googleapis.com/directions/v2:computeRoutes"
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps,routes.legs.duration,routes.legs.distanceMeters,routes.legs.steps.transitDetails"
        }
        
        body = {
            "origin": {
                "location": {
                    "latLng": {
                        "latitude": user_lat,
                        "longitude": user_lng
                    }
                }
            },
            "destination": {
                "location": {
                    "latLng": {
                        "latitude": destination_coords["lat"],
                        "longitude": destination_coords["lng"]
                    }
                }
            },
            "travelMode": "WALK",
            "routingPreference": "TRAFFIC_AWARE"
        }
        
        response = requests.post(url, headers=headers, json=body, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if 'routes' in data and data['routes']:
                return _parse_walking_routes_api_response(data['routes'][0], user_lat, user_lng, destination, departure_time)
        
        logger.error(f"Routes API returned status {response.status_code}")
        return {
            "id": f"walking_api_error_{int(now.timestamp())}",
            "departureCountdownMinutes": 0,
            "totalTravelTimeMinutes": 0,
            "estimatedArrivalTime": "N/A",
            "routeSummaryIcons": ["error"],
            "steps": [{
                "id": "api_error",
                "type": "error",
                "startTime": now.strftime("%H:%M"),
                "locationName": "API Error",
                "durationMinutes": 0,
                "details": {
                    "error": f"Google Routes API error: {response.status_code}"
                },
                "status": "error"
            }],
            "ticketPrice": None,
            "mapData": {
                "startCoordinates": {"lat": user_lat, "lng": user_lng},
                "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
            },
            "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
            "type": "walking",
            "priority": 999
        }
        
    except Exception as e:
        logger.error(f"Error calling Routes API for walking: {e}")
        return {
            "id": f"walking_exception_{int(now.timestamp())}",
            "departureCountdownMinutes": 0,
            "totalTravelTimeMinutes": 0,
            "estimatedArrivalTime": "N/A",
            "routeSummaryIcons": ["error"],
            "steps": [{
                "id": "exception_error",
                "type": "error",
                "startTime": now.strftime("%H:%M"),
                "locationName": "Exception Error",
                "durationMinutes": 0,
                "details": {
                    "error": f"Routes API exception: {str(e)}"
                },
                "status": "error"
            }],
            "ticketPrice": None,
            "mapData": {
                "startCoordinates": {"lat": user_lat, "lng": user_lng},
                "endCoordinates": {"lat": destination_coords["lat"], "lng": destination_coords["lng"]},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
            },
            "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
            "type": "walking",
            "priority": 999
        }

def _parse_walking_routes_api_response(route_data: Dict[str, Any], user_lat: float, user_lng: float, destination: str, departure_time: datetime) -> Dict[str, Any]:
    """Parse Google Routes API response for walking into our recommendation format"""
    
    # Extract route information
    duration_seconds = int(route_data.get('duration', '0s').rstrip('s'))
    duration_minutes = duration_seconds // 60
    arrival_time = departure_time + timedelta(minutes=duration_minutes)
    
    # For walking, create a simplified step structure
    steps = [
        {
            "id": "walk_start",
            "type": "walk",
            "startTime": departure_time.strftime("%H:%M"),
            "locationName": "Current Location",
            "durationMinutes": duration_minutes,
            "details": {
                "distanceMeters": int(route_data.get('distanceMeters', 0)),
                "directionOrDestination": f"to {destination}"
            },
            "status": "upcoming"
        },
        {
            "id": "walk_destination",
            "type": "destination",
            "startTime": arrival_time.strftime("%H:%M"),
            "locationName": destination,
            "status": "upcoming"
        }
    ]
    
    return {
        "id": f"walking_{int(departure_time.timestamp())}",
        "departureCountdownMinutes": 2,
        "totalTravelTimeMinutes": duration_minutes,
        "estimatedArrivalTime": arrival_time.strftime("%H:%M"),
        "routeSummaryIcons": ["walk", "destination"],
        "steps": steps,
        "mapData": {
            "startCoordinates": {"lat": user_lat, "lng": user_lng},
            "endCoordinates": {"lat": user_lat + 0.01, "lng": user_lng + 0.01},
                    "waypoints": [{"lat": user_lat, "lng": user_lng}, {"lat": user_lat + 0.01, "lng": user_lng + 0.01}]
        },
        "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
        "type": "walking",
        "priority": 3
    }


def _generate_general_recommendation(
    user_lat: float, user_lng: float, destination: str, distance_km: float, now: datetime, destination_coords: Dict[str, float]
) -> Dict[str, Any]:
    """Generate general route recommendation"""
    
    departure_time = now + timedelta(minutes=5)
    travel_time_minutes = int(distance_km * 3)  # General estimate
    arrival_time = departure_time + timedelta(minutes=travel_time_minutes)
    
    steps = [
        {
            "id": "general_start",
            "type": "walk",
            "startTime": departure_time.strftime("%H:%M"),
            "locationName": "Current Location",
            "durationMinutes": 5,
            "details": {
                "distanceMeters": 300,
                "directionOrDestination": "to transport"
            },
            "status": "upcoming"
        },
        {
            "id": "general_transport",
            "type": "bus",
            "startTime": (departure_time + timedelta(minutes=5)).strftime("%H:%M"),
            "locationName": "Transport Hub",
            "durationMinutes": travel_time_minutes - 10,
            "details": {
                "lineIdentifier": "Any",
                "directionOrDestination": "→ " + destination
            },
            "status": "upcoming"
        },
        {
            "id": "general_destination",
            "type": "destination",
            "startTime": arrival_time.strftime("%H:%M"),
            "locationName": destination,
            "status": "upcoming"
        }
    ]
    
    return {
        "id": f"general_{int(now.timestamp())}",
        "departureCountdownMinutes": 5,
        "totalTravelTimeMinutes": travel_time_minutes,
        "estimatedArrivalTime": arrival_time.strftime("%H:%M"),
        "routeSummaryIcons": ["walk", "bus", "destination"],
        "steps": steps,
        "mapData": {
            "startCoordinates": {"lat": user_lat, "lng": user_lng},
            "endCoordinates": {"lat": user_lat + 0.01, "lng": user_lng + 0.01},
            "waypoints": [
                {"lat": user_lat, "lng": user_lng},
                {"lat": user_lat + 0.01, "lng": user_lng + 0.01}
            ]
        },
        "navigationUrl": f"https://maps.google.com/maps/dir/{user_lat},{user_lng}/{destination}",
        "type": "general",
        "priority": 4
    }
