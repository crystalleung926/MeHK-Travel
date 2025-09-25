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
                
                # Call the tool with the user's response
                tool_result = handle_location_permission_tool(
                    permission_granted=permission_granted,
                    user_location=user_location,
                    destination=destination,
                    error_message=error_message
                )
                
                # Parse the tool result
                import json
                result_data = json.loads(tool_result)
                
                # Send the tool result as status update
                status_update = {
                    'type': 'status_update',
                    'data': {
                        'tool_name': 'handle_location_permission_tool',
                        'result': result_data,
                        'conversation_id': conversation_id
                    }
                }
                yield f"data: {json.dumps(status_update)}\n\n"
                
                # If we have both location and destination, calculate route
                if result_data.get('success') and result_data.get('can_show_route'):
                    from ..services.chat.tools.map_control_tool import control_map_tool
                    
                    # Calculate route with both coordinates
                    route_result = control_map_tool(
                        action="calculate_route",
                        coordinates=[
                            {"lat": user_location["lat"], "lng": user_location["lng"]},
                            {"lat": destination["lat"], "lng": destination["lng"]}
                        ]
                    )
                    
                    # Send route result as status update
                    route_data = json.loads(route_result)
                    route_update = {
                        'type': 'status_update',
                        'data': {
                            'tool_name': 'control_map_tool',
                            'result': route_data,
                            'conversation_id': conversation_id
                        }
                    }
                    yield f"data: {json.dumps(route_update)}\n\n"
                    
                    # Generate AI response about the route
                    ai_response = f"Perfect! I've calculated the route from your location to the destination. The route has been displayed on the map."
                    
                elif not permission_granted:
                    # Permission denied - show destination only
                    from ..services.chat.tools.map_control_tool import control_map_tool
                    
                    # Add marker for destination
                    marker_result = control_map_tool(
                        action="add_marker",
                        marker_data={
                            "position": destination,
                            "title": "Destination",
                            "type": "destination"
                        }
                    )
                    
                    # Send marker result as status update
                    marker_data = json.loads(marker_result)
                    marker_update = {
                        'type': 'status_update',
                        'data': {
                            'tool_name': 'control_map_tool',
                            'result': marker_data,
                            'conversation_id': conversation_id
                        }
                    }
                    yield f"data: {json.dumps(marker_update)}\n\n"
                    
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
                'Connection': 'keep-alive',
                'Content-Type': 'text/plain; charset=utf-8'
            }
        )
        
    except Exception as e:
        logger.error(f"Error in handle_location_permission route: {e}")
        return jsonify({'error': str(e)}), 500
