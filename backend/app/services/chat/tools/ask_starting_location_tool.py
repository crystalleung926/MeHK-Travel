"""
Tool for AI to ask user about their starting location
"""
import json
import logging
from typing import Dict, Any, Optional
from langchain.tools import tool

logger = logging.getLogger(__name__)

@tool
def ask_starting_location_tool(
    destination: str,
    context: Optional[str] = None
) -> str:
    """
    Ask the user to clarify their starting location for route planning.
    
    Args:
        destination: The destination they want to go to
        context: Additional context about the conversation
    
    Returns:
        JSON string with the AI's question and available options
    """
    try:
        logger.info(f"🤔 Asking about starting location for destination: {destination}")
        
        # Create structured data for AI to generate appropriate message
        if context and "current location" in context.lower():
            # If user mentioned current location, ask for confirmation
            message_type = "confirm_current_location"
            options = [
                "Use my current location",
                "Specify a different starting location"
            ]
        else:
            # General question about starting point
            message_type = "ask_starting_location"
            options = [
                "Use my current location",
                "Specify a different starting location"
            ]
        
        result = {
            "success": True,
            "action": "ask_starting_location",
            "ui_action": "show_starting_location_form",
            "message_type": message_type,
            "destination": destination,
            "options": options,
            "metadata": {
                "requires_user_choice": True,
                "next_step": "location_choice",
                "ai_should_generate_message": True
            }
        }
        
        logger.info(f"🤔 Starting location question prepared for destination: {destination}")
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error asking about starting location: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "I'm having trouble asking about your starting location. Please try again."
        })

@tool
def handle_starting_location_choice_tool(
    choice: str,
    destination: str,
    custom_starting_location: str = ""
) -> str:
    """
    Handle the user's choice about their starting location.
    
    Args:
        choice: User's choice ("current" or "custom")
        destination: The destination they want to go to
        custom_starting_location: Custom starting location if choice is "custom"
    
    Returns:
        JSON string with next steps based on user's choice
    """
    try:
        logger.info(f"📍 Handling starting location choice: {choice} for destination: {destination}")
        
        if choice.lower() in ["current", "use my current location", "current location"]:
            # User wants to use current location
            result = {
                "success": True,
                "action": "request_location_permission",
                "message": f"Perfect! I'll use your current location to plan the route to {destination}. Please allow location access when prompted.",
                "destination": destination,
                "use_current_location": True,
                "metadata": {
                    "next_step": "location_permission"
                }
            }
            
        elif choice.lower() in ["custom", "different", "specify", "other"]:
            # User wants to specify a different starting location
            if custom_starting_location and custom_starting_location.strip():
                result = {
                    "success": True,
                    "action": "geocode_starting_location",
                    "message": f"Got it! I'll help you plan the route from {custom_starting_location} to {destination}. Let me get the coordinates for your starting location.",
                    "destination": destination,
                    "custom_starting_location": custom_starting_location,
                    "metadata": {
                        "next_step": "geocode_starting"
                    }
                }
            else:
                result = {
                    "success": True,
                    "action": "ask_custom_starting_location",
                    "message": f"Sure! Please tell me the starting location for your route to {destination}. You can provide an address, landmark, or area name.",
                    "destination": destination,
                    "metadata": {
                        "next_step": "get_custom_location"
                    }
                }
        else:
            # Unclear choice, ask for clarification
            result = {
                "success": True,
                "action": "clarify_starting_location",
                "message": f"I'm not sure what you mean by '{choice}'. Please choose one of the options: use your current location, or specify a different starting location for your route to {destination}.",
                "destination": destination,
                "options": [
                    "Use my current location",
                    "Specify a different starting location"
                ],
                "metadata": {
                    "next_step": "clarify_choice"
                }
            }
        
        logger.info(f"📍 Starting location choice handled: {result['action']}")
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error handling starting location choice: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "I'm having trouble processing your starting location choice. Please try again."
        })

@tool
def geocode_starting_location_tool(
    starting_location: str,
    destination: str
) -> str:
    """
    Geocode a custom starting location and prepare for route planning.
    
    Args:
        starting_location: The custom starting location to geocode
        destination: The destination they want to go to
    
    Returns:
        JSON string with geocoded coordinates or error
    """
    try:
        logger.info(f"🌍 Geocoding starting location: {starting_location}")
        
        # Import geocoding function
        from .location_permission_tool import geocode_place
        
        # Geocode the starting location
        coordinates = geocode_place(starting_location)
        
        if coordinates:
            result = {
                "success": True,
                "action": "route_with_custom_start",
                "message": f"Great! I found {starting_location} at coordinates {coordinates['lat']:.4f}, {coordinates['lng']:.4f}. Now I can plan your route to {destination}.",
                "destination": destination,
                "starting_location": starting_location,
                "starting_coordinates": coordinates,
                "metadata": {
                    "next_step": "calculate_route"
                }
            }
        else:
            result = {
                "success": False,
                "action": "geocoding_failed",
                "message": f"I couldn't find the location '{starting_location}'. Please try a different address or landmark name.",
                "destination": destination,
                "metadata": {
                    "next_step": "retry_geocoding"
                }
            }
        
        logger.info(f"🌍 Geocoding result: {result['action']}")
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error geocoding starting location: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": f"I'm having trouble finding the location '{starting_location}'. Please try again with a different address."
        })
