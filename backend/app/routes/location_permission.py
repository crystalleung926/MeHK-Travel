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
        
        logger.info(f"📍 Handling location permission response: granted={permission_granted}")
        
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
                
                # If we have both location and destination, send coordinates to frontend
                if result_data.get('success') and result_data.get('can_show_route'):
                    # Send route data directly to frontend for Google Maps API
                    route_data = {
                        "success": True,
                        "action": "calculate_route",
                        "waypoints": [
                            {"lat": user_location["lat"], "lng": user_location["lng"]},
                            {"lat": destination["lat"], "lng": destination["lng"]}
                        ],
                        "message": "Route coordinates sent to frontend for calculation"
                    }
                    
                    route_update = {
                        'type': 'status_update',
                        'data': {
                            'tool_name': 'location_permission_tool',
                            'result': route_data,
                            'conversation_id': conversation_id
                        }
                    }
                    yield f"data: {json.dumps(route_update)}\n\n"
                    
                    # Generate AI response about the route
                    ai_response = f"Perfect! I have your location and the destination coordinates. The route will be calculated and displayed on the map."
                    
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
                    
                    ai_response = "I understand you prefer not to share your location. I've marked the destination on the map for you. You can still see where it is and plan your visit."
                    
                else:
                    # Permission granted but location unavailable
                    ai_response = "I have permission to access your location, but I couldn't get your current coordinates. Please check your browser settings or try again."
                
                # Send final AI response
                final_response = {
                    'type': 'complete',
                    'response': ai_response,
                    'metadata': {
                        'conversation_id': conversation_id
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
