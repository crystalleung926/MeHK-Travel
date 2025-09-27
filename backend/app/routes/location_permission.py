"""
Location Permission Route
Handles location permission responses from frontend
"""

from flask import Blueprint, request, Response, jsonify
from ..controllers.voice_graph_controller import VoiceGraphController
import logging
import json

logger = logging.getLogger(__name__)

location_permission_bp = Blueprint('location_permission', __name__)

def calculate_distance(loc1, loc2):
    """Calculate driving distance between two coordinates using Google Routes API"""
    import requests
    import os
    from datetime import datetime, timedelta
    
    try:
        # Get Google Maps API key from environment
        api_key = os.getenv('GOOGLE_MAPS_API_KEY') or os.getenv('GOOGLE_API_KEY')
        if not api_key:
            logger.warning("Google Maps API key not found, using Haversine formula")
            return calculate_distance_haversine(loc1, loc2)
        
        # Use Google Routes API for accurate driving distance with traffic data
        origin = f"{loc1['lat']},{loc1['lng']}"
        destination = f"{loc2['lat']},{loc2['lng']}"
        
        url = "https://routes.googleapis.com/directions/v2:computeRoutes"
        headers = {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': api_key,
            'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline'
        }
        
        payload = {
            "origin": {
                "location": {
                    "latLng": {
                        "latitude": loc1['lat'],
                        "longitude": loc1['lng']
                    }
                }
            },
            "destination": {
                "location": {
                    "latLng": {
                        "latitude": loc2['lat'],
                        "longitude": loc2['lng']
                    }
                }
            },
            "travelMode": "DRIVE",
            "routingPreference": "TRAFFIC_AWARE",
            "departureTime": f"{(datetime.now() + timedelta(hours=1)).strftime('%Y-%m-%dT%H:%M:%SZ')}",  # 1 hour from now for traffic data
            "computeAlternativeRoutes": False,
            "routeModifiers": {
                "avoidTolls": False,
                "avoidHighways": False,
                "avoidFerries": False
            },
            "languageCode": "en-US",
            "units": "METRIC"
        }
        
        response = requests.post(url, headers=headers, json=payload, timeout=10)
        data = response.json()
        
        if 'routes' in data and data['routes']:
            route = data['routes'][0]
            distance_meters = route.get('distanceMeters', 0)
            distance_km = distance_meters / 1000
            duration_seconds = route.get('duration', '0s')
            
            logger.info(f"Google Routes API: {distance_km:.1f} km, Duration: {duration_seconds}")
            return distance_km
        else:
            logger.warning(f"Google Routes API error: {data.get('error', {}).get('message', 'Unknown error')}")
            return calculate_distance_haversine(loc1, loc2)
            
    except Exception as e:
        logger.error(f"Error calling Google Routes API: {e}")
        return calculate_distance_haversine(loc1, loc2)

def calculate_distance_haversine(loc1, loc2):
    """Fallback distance calculation using Haversine formula"""
    import math
    lat1, lng1 = loc1['lat'], loc1['lng']
    lat2, lng2 = loc2['lat'], loc2['lng']
    
    R = 6371  # Earth's radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat/2) * math.sin(dlat/2) + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2) * math.sin(dlng/2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c


@location_permission_bp.route('/handle-location-permission', methods=['POST'])
def handle_location_permission():
    """Handle location permission response from frontend"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        # Extract data from request
        permission_granted = data.get('permission_granted', False)
        user_location = data.get('user_location')
        destination = data.get('destination')
        error_message = data.get('error_message')
        conversation_id = data.get('conversation_id')
        
        # Debug logging
        logger.info(f"📍 Location permission request received:")
        logger.info(f"  - Permission granted: {permission_granted}")
        logger.info(f"  - User location: {user_location}")
        logger.info(f"  - Destination: {destination}")
        logger.info(f"  - Error message: {error_message}")
        logger.info(f"  - Conversation ID: {conversation_id}")
        
        if not conversation_id:
            return jsonify({'error': 'conversation_id is required'}), 400
        
        # Create voice graph controller
        voice_controller = VoiceGraphController()
        
        # Create a generator function to stream the response
        def generate_response():
            try:
                # Use the handle_location_permission_tool to process the response
                from ..services.chat.tools.location_permission_tool import handle_location_permission_tool
                
                # Call the tool with the user's response using invoke() method
                tool_result = handle_location_permission_tool.invoke({
                    "permission_granted": permission_granted,
                    "user_location": user_location,
                    "destination": destination,
                    "error_message": error_message
                })
                
                # Parse the tool result
                import json
                result_data = json.loads(tool_result)
                
                # Send the tool result as status update
                status_update = {
                    'type': 'status_update',
                    'data': {
                        'message': result_data.get('message', 'Tool completed successfully'),
                        'status': {
                        'tool_name': 'handle_location_permission_tool',
                            'result': result_data,
                            'conversation_id': conversation_id
                        }
                    }
                }
                yield f"data: {json.dumps(status_update)}\n\n"
                
                # Initialize variables for AI continuation
                distance_km = None
                route_data = None
                
                # If we have both location and destination, send route data with button action
                if result_data.get('success') and result_data.get('can_show_route'):
                    # The tool already calculated distance and prepared route data
                    route_data = result_data.get('route_data', {})
                    
                    # Send route data with button action to frontend
                    route_update_data = {
                        "success": True,
                        "action": "show_route_button",
                        "route_data": route_data,
                        "message": "Route data ready - click button to show on map"
                    }
                    
                    route_update = {
                        'type': 'status_update',
                        'data': {
                            'tool_name': 'location_permission_tool',
                            'result': route_update_data,
                            'conversation_id': conversation_id
                        }
                    }
                    yield f"data: {json.dumps(route_update)}\n\n"
                    
                elif not permission_granted:
                    # Permission denied - send destination coordinates for frontend to show marker
                    destination_data = {
                        "success": True,
                        "action": "add_marker",
                        "marker_data": {
                            "position": destination,
                            "title": "Destination",
                            "type": "destination"
                        },
                        "message": "Destination marker sent to frontend"
                    }
                    
                    destination_update = {
                        'type': 'status_update',
                        'data': {
                            'tool_name': 'location_permission_tool',
                            'result': destination_data,
                            'conversation_id': conversation_id
                        }
                    }
                    yield f"data: {json.dumps(destination_update)}\n\n"
                    
                else:
                    # Permission granted but location unavailable - no additional data to send
                    pass
                
                # Send final response with location data for AI to continue
                final_response = {
                    'type': 'complete',
                    'response': result_data.get('message', 'Location permission processed successfully.'),
                    'metadata': {
                        'conversation_id': conversation_id,
                        'location_data': {
                            'user_location': user_location if permission_granted and user_location else None,
                            'destination': destination,
                            'distance_km': route_data.get('distance_km') if route_data else None,
                            'permission_granted': permission_granted,
                            'route_data': route_data
                        }
                    }
                }
                yield f"data: {json.dumps(final_response)}\n\n"
                
            except Exception as e:
                logger.error(f"Error in location permission handling: {e}")
                error_response = {
                    'type': 'error',
                    'message': f'Error processing location permission: {str(e)}',
                    'metadata': {
                        'conversation_id': conversation_id
                    }
                }
                yield f"data: {json.dumps(error_response)}\n\n"
        
        return Response(
            generate_response(),
            mimetype='text/plain',
            headers={
                'Cache-Control': 'no-cache',
                'Content-Type': 'text/plain; charset=utf-8'
            }
        )
        
    except Exception as e:
        logger.error(f"Error in handle_location_permission route: {e}")
        return jsonify({'error': str(e)}), 500
