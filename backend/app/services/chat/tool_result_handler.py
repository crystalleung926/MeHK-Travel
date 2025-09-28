"""
Tool Result Handler

This module handles parsing tool results and directly updating the conversation state
with structured data. This eliminates the need for post-processing and ensures
immediate state updates when tools execute.
"""

import json
import logging
from typing import Dict, Any, List, Optional
from app.models.state_data import EventData, PlaceData, WeatherData, RouteData, RouteStep

logger = logging.getLogger(__name__)


class ToolResultHandler:
    """Handles tool result parsing and direct state updates"""
    
    # Tool type mapping for better routing - ONLY ACTUAL EXISTING TOOLS
    TOOL_TYPES = {
        # Location tools (4 tools)
        "handle_location_with_coordinates_tool": "location",
        "handle_direct_location_tool": "location",
        "ask_starting_location_tool": "location",
        "handle_starting_location_choice_tool": "location",
        "geocode_starting_location_tool": "location",
        
        # Route tools (1 tool)
        "generate_route_recommendations_tool": "route",
        
        # Event tools (11 tools)
        "create_event_tool": "event",
        "create_event_interactive_tool": "event",
        "get_event_creation_form_tool": "event",
        "search_hk_events_tool": "event",
        "search_events_by_description_tool": "event",
        "select_event_tool": "event",
        "process_event_selection": "event",
        "select_events_tool": "event",
        "get_event_details_tool": "event",
        "create_itinerary_tool": "event",
        "create_multi_day_trip_plan": "event",
        "get_hong_kong_attractions": "event",
        "get_user_events_list_tool": "event",
        "add_event_to_user_list_tool": "event",
        "remove_event_from_user_list_tool": "event",
        
        # Place tools (2 tools)
        "search_places_around_location_tool": "place",
        "search_nearby_facilities_tool": "place",
        
        # Weather tools (1 tool)
        "get_weather_tool": "weather",
        
        # Map tools (2 tools)
        "control_map_tool": "map",
        "get_nearby_facilities_tool": "map",
        "suggest_route_optimization_tool": "map",
        
        # Web search tools (1 tool)
        "web_search_tool": "web_search",
    }
    
    @staticmethod
    def handle_tool_result(tool_name: str, parsed_result: Any, state) -> bool:
        """
        Handle tool result and directly update state with structured data
        
        Args:
            tool_name: Name of the tool that was executed
            parsed_result: Parsed result from the tool (dict or string)
            state: ConversationState object to update
            
        Returns:
            bool: True if state was updated, False otherwise
        """
        try:
            # Ensure we have a dict to work with
            if isinstance(parsed_result, str):
                try:
                    result_dict = json.loads(parsed_result)
                except json.JSONDecodeError:
                    # Try to parse as Python dict string
                    import ast
                    result_dict = ast.literal_eval(parsed_result)
            else:
                result_dict = parsed_result
            
            if not isinstance(result_dict, dict):
                return False
            
            # Route to specific handlers based on tool type
            tool_type = ToolResultHandler.TOOL_TYPES.get(tool_name, "unknown")
            logger.info(f"🔧 Routing tool '{tool_name}' with type '{tool_type}'")
            
            if tool_type == "event":
                return ToolResultHandler._handle_event_tool(tool_name, result_dict, state)
            elif tool_type == "place":
                return ToolResultHandler._handle_place_tool(tool_name, result_dict, state)
            elif tool_type == "weather":
                return ToolResultHandler._handle_weather_tool(tool_name, result_dict, state)
            elif tool_type == "location":
                return ToolResultHandler._handle_location_tool(tool_name, result_dict, state)
            elif tool_type == "route":
                return ToolResultHandler._handle_route_tool(tool_name, result_dict, state)
            elif tool_type == "schedule":
                return ToolResultHandler._handle_schedule_tool(tool_name, result_dict, state)
            elif tool_type == "map":
                return ToolResultHandler._handle_map_tool(tool_name, result_dict, state)
            elif tool_type == "web_search":
                return ToolResultHandler._handle_web_search_tool(tool_name, result_dict, state)
            else:
                logger.warning(f"⚠️ Unknown tool type '{tool_type}' for tool '{tool_name}'")
                return False
            
        except Exception as e:
            logger.error(f"Error handling tool result for {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_event_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle event-related tools"""
        try:
            if not result_dict.get("success", False):
                return False
            
            # Handle create_event_tool (single event)
            if tool_name == "create_event_tool" and "event_data" in result_dict:
                event_data = result_dict["event_data"]
                event_obj = EventData(
                    event_name=event_data.get("event_name", ""),
                    event_type=event_data.get("event_type", "all"),
                    date_start=event_data.get("date_start", ""),
                    date_end=event_data.get("date_end"),
                    time=event_data.get("time_start"),
                    location=event_data.get("location", ""),
                    address=event_data.get("address"),
                    price=str(event_data.get("price", 0)) if event_data.get("price") is not None else None,
                    description=event_data.get("search_text") or event_data.get("description"),
                    url=event_data.get("url"),
                    website=event_data.get("website"),
                    source="user_created",
                    latitude=event_data.get("latitude"),
                    longitude=event_data.get("longitude")
                )
                
                # Add to state (prevent duplicates)
                if not hasattr(state, 'events') or state.events is None:
                    state.events = []
                
                # Check for duplicates based on event name, date, and location
                event_key = f"{event_data.get('event_name')}_{event_data.get('date_start')}_{event_data.get('location')}"
                existing_keys = [f"{e.get('event_name', '')}_{e.get('date_start', '')}_{e.get('location', '')}" for e in state.events]
                
                if event_key not in existing_keys:
                    state.events.append(event_obj.dict())
                    logger.info(f"✅ Added event '{event_data.get('event_name')}' directly to state")
                else:
                    logger.info(f"⚠️ Event '{event_data.get('event_name')}' already exists in state, skipping duplicate")
                return True
            
            # Handle search tools (multiple events)
            elif "events" in result_dict:
                events = result_dict.get("events", [])
                for event_data in events:
                    event_obj = EventData(
                        event_name=event_data.get("event_name", ""),
                        event_type=event_data.get("event_type", "all"),
                        date_start=event_data.get("date_start", ""),
                        date_end=event_data.get("date_end"),
                        time=event_data.get("time"),
                        location=event_data.get("location", ""),
                        address=event_data.get("address"),
                        price=event_data.get("price"),
                        description=event_data.get("description"),
                        url=event_data.get("url"),
                        website=event_data.get("website"),
                        source=event_data.get("source", "search"),
                        latitude=event_data.get("latitude"),
                        longitude=event_data.get("longitude")
                    )
                    
                    if not hasattr(state, 'events') or state.events is None:
                        state.events = []
                    state.events.append(event_obj.dict())
                
                logger.info(f"✅ Added {len(events)} events from {tool_name} to state")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error handling event tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_place_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle place-related tools"""
        try:
            if not result_dict.get("success", False):
                return False
            
            # Handle single place details
            if "place" in result_dict:
                place_data = result_dict["place"]

                # Normalize types: price_level -> str; photos -> List[str]
                raw_price_level = place_data.get("price_level") or place_data.get("priceLevel")
                price_level: Optional[str] = None
                if raw_price_level is not None:
                    try:
                        price_level = str(raw_price_level)
                    except Exception:
                        price_level = None

                raw_photos = place_data.get("photos", [])
                photos: List[str] = []
                try:
                    for p in raw_photos:
                        if isinstance(p, str):
                            photos.append(p)
                        elif isinstance(p, dict):
                            photos.append(p.get("googleMapsUri") or p.get("photoUri") or p.get("name") or "")
                    photos = [p for p in photos if p]
                except Exception:
                    photos = []

                place_obj = PlaceData(
                    name=place_data.get("name", ""),
                    address=place_data.get("address", ""),
                    description=place_data.get("description"),
                    rating=place_data.get("rating"),
                    price_level=price_level,
                    place_type=place_data.get("place_type"),
                    url=place_data.get("url"),
                    website=place_data.get("website"),
                    latitude=place_data.get("latitude"),
                    longitude=place_data.get("longitude"),
                    opening_hours=place_data.get("opening_hours"),
                    photos=photos
                )
                
                if not hasattr(state, 'places') or state.places is None:
                    state.places = []
                state.places.append(place_obj.dict())
                logger.info(f"✅ Added place '{place_data.get('name')}' directly to state")
                return True
            
            # Handle multiple places (search_places_around_location_tool)
            elif "places" in result_dict:
                places = result_dict.get("places", [])
                for place_data in places:
                    # Handle both old format and new format from places_around_location_tool
                    position = place_data.get("position", {})
                    latitude = position.get("lat") if position else place_data.get("latitude")
                    longitude = position.get("lng") if position else place_data.get("longitude")
                    
                    # Normalize types
                    raw_price_level = place_data.get("price_level") or place_data.get("priceLevel")
                    price_level: Optional[str] = None
                    if raw_price_level is not None:
                        try:
                            price_level = str(raw_price_level)
                        except Exception:
                            price_level = None

                    raw_photos = place_data.get("photos", [])
                    photos: List[str] = []
                    try:
                        for p in raw_photos:
                            if isinstance(p, str):
                                photos.append(p)
                            elif isinstance(p, dict):
                                photos.append(p.get("googleMapsUri") or p.get("photoUri") or p.get("name") or "")
                        photos = [p for p in photos if p]
                    except Exception:
                        photos = []

                    place_obj = PlaceData(
                        name=place_data.get("name", ""),
                        address=place_data.get("address", ""),
                        description=place_data.get("description"),
                        rating=place_data.get("rating"),
                        price_level=price_level,
                        place_type=place_data.get("place_type") or place_data.get("category"),
                        url=place_data.get("url"),
                        website=place_data.get("website"),
                        latitude=latitude,
                        longitude=longitude,
                        opening_hours=place_data.get("opening_hours"),
                        photos=photos
                    )
                    
                    if not hasattr(state, 'places') or state.places is None:
                        state.places = []
                    state.places.append(place_obj.dict())
                
                logger.info(f"✅ Added {len(places)} places from {tool_name} to state")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error handling place tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_weather_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle weather-related tools"""
        try:
            if not result_dict.get("success", False):
                return False
            
            weather_info = result_dict.get("weather", {})
            location = result_dict.get("location", "Hong Kong")
            
            weather_obj = WeatherData(
                location=location,
                temperature=weather_info.get("temperature"),
                condition=weather_info.get("condition"),
                humidity=weather_info.get("humidity"),
                wind_speed=weather_info.get("wind_speed"),
                wind_direction=weather_info.get("wind_direction"),
                precipitation_probability=weather_info.get("precipitation_probability"),
                summary=result_dict.get("summary", ""),
                warnings=result_dict.get("warnings", [])
            )
            
            if not hasattr(state, 'weather') or state.weather is None:
                state.weather = []
            state.weather.append(weather_obj.dict())
            logger.info(f"✅ Added weather data for {location} directly to state")
            return True
            
        except Exception as e:
            logger.error(f"Error handling weather tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_location_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle location-related tools that return recommendations"""
        try:
            if not result_dict.get("success", False):
                return False
            
            # Handle route recommendations from location tools
            recommendations = result_dict.get("recommendations", [])
            if recommendations:
                if not hasattr(state, 'recommendations') or state.recommendations is None:
                    state.recommendations = []
                state.recommendations.extend(recommendations)
                logger.info(f"✅ Added {len(recommendations)} routes from {tool_name} to state")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error handling location tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_route_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle route-related tools"""
        try:
            if not result_dict.get("success", False):
                return False
            
            # Handle route recommendations (new format) - convert to RouteData objects
            recommendations = result_dict.get("recommendations", [])
            if recommendations:
                for route_data in recommendations:
                    # Convert steps to RouteStep objects
                    steps = []
                    for step_data in route_data.get("steps", []):
                        step_obj = RouteStep(
                            id=step_data.get("id", ""),
                            type=step_data.get("type", ""),
                            startTime=step_data.get("startTime", ""),
                            locationName=step_data.get("locationName", ""),
                            durationMinutes=step_data.get("durationMinutes"),
                            status=step_data.get("status", "upcoming"),
                            details=step_data.get("details")
                        )
                        steps.append(step_obj)
                    
                    # Create RouteData object from route recommendation
                    route_obj = RouteData(
                        id=route_data.get("id", ""),
                        name=f"Route to {route_data.get('steps', [{}])[-1].get('locationName', 'Destination')}",
                        description=f"{route_data.get('type', 'route').title()} route - {route_data.get('totalTravelTimeMinutes', 0)} minutes",
                        departureCountdownMinutes=route_data.get("departureCountdownMinutes"),
                        totalTravelTimeMinutes=route_data.get("totalTravelTimeMinutes"),
                        total_duration=route_data.get("totalTravelTimeMinutes"),  # For backward compatibility
                        estimatedArrivalTime=route_data.get("estimatedArrivalTime"),
                        routeSummaryIcons=route_data.get("routeSummaryIcons", []),
                        steps=steps,
                        total_distance=route_data.get('mapData', {}).get('distanceMeters', 0) / 1000 if route_data.get('mapData', {}).get('distanceMeters') else None,
                        transportation_mode=route_data.get("type", "unknown"),  # For backward compatibility
                        type=route_data.get("type"),
                        ticketPrice=route_data.get("ticketPrice"),
                        mapData=route_data.get("mapData"),
                        waypoints=route_data.get("mapData", {}).get("waypoints", []),  # For backward compatibility
                        navigationUrl=route_data.get("navigationUrl"),
                        map_url=route_data.get("navigationUrl"),  # For backward compatibility
                        priority=route_data.get("priority")
                    )
                    
                    if not hasattr(state, 'routes') or state.routes is None:
                        state.routes = []
                    state.routes.append(route_obj.dict())
                
                logger.info(f"✅ Added {len(recommendations)} routes from {tool_name} to state")
                return True
            
            # Handle traditional routes (fallback) - convert to RouteData objects
            routes = result_dict.get("routes", [])
            for route_data in routes:
                route_obj = RouteData(
                    id=route_data.get("route_id", ""),
                    route_id=route_data.get("route_id", ""),  # For backward compatibility
                    name=route_data.get("name", ""),
                    description=route_data.get("description"),
                    total_distance=route_data.get("total_distance"),
                    total_duration=route_data.get("total_duration"),
                    transportation_mode=route_data.get("transportation_mode", "walking"),
                    waypoints=route_data.get("waypoints", []),
                    polyline=route_data.get("polyline"),
                    map_url=route_data.get("map_url")
                )
                
                if not hasattr(state, 'routes') or state.routes is None:
                    state.routes = []
                state.routes.append(route_obj.dict())
            
            if routes:
                logger.info(f"✅ Added {len(routes)} routes from {tool_name} to state")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error handling route tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_schedule_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle schedule/planning tools"""
        try:
            if not result_dict.get("success", False):
                return False
            
            # Handle trip planning tools
            if "plan" in result_dict or "days" in result_dict:
                plan_data = result_dict.get("plan", {})
                days = result_dict.get("days", [])
                
                # Convert plan events to EventData objects
                for day_data in days:
                    day_events = day_data.get("events", [])
                    for event_data in day_events:
                        event_obj = EventData(
                            event_name=event_data.get("event_name", ""),
                            event_type=event_data.get("event_type", "all"),
                            date_start=event_data.get("date_start", ""),
                            date_end=event_data.get("date_end"),
                            time=event_data.get("time"),
                            location=event_data.get("location", ""),
                            address=event_data.get("address"),
                            price=event_data.get("price"),
                            description=event_data.get("description"),
                            url=event_data.get("url"),
                            website=event_data.get("website"),
                            source="trip_plan",
                            latitude=event_data.get("latitude"),
                            longitude=event_data.get("longitude")
                        )
                        
                        if not hasattr(state, 'events') or state.events is None:
                            state.events = []
                        state.events.append(event_obj.dict())
                
                logger.info(f"✅ Added trip plan events from {tool_name} to state")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error handling schedule tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_web_search_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle web search tools"""
        try:
            # Web search tools typically don't need special state handling
            # They just return search results that are used by the AI
            logger.info(f"✅ Web search tool {tool_name} executed successfully")
            return True
            
        except Exception as e:
            logger.error(f"Error handling web search tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def _handle_map_tool(tool_name: str, result_dict: Dict[str, Any], state) -> bool:
        """Handle map control tools"""
        try:
            if not result_dict.get("success", False):
                return False
            
            # Map control tools typically don't add structured data to state
            # but we can log the action for debugging
            action = result_dict.get("action", "unknown")
            logger.info(f"✅ Map control action '{action}' executed via {tool_name}")
            return True
            
        except Exception as e:
            logger.error(f"Error handling map tool {tool_name}: {e}")
            return False
    
    @staticmethod
    def create_tool_message_content(tool_name: str, parsed_result: Any) -> str:
        """
        Create tool message content as JSON string for direct parsing
        
        Args:
            tool_name: Name of the tool
            parsed_result: Parsed result from the tool
            
        Returns:
            str: JSON string representation of the result
        """
        try:
            # Ensure we have a dict
            if isinstance(parsed_result, str):
                try:
                    result_dict = json.loads(parsed_result)
                except json.JSONDecodeError:
                    import ast
                    result_dict = ast.literal_eval(parsed_result)
            else:
                result_dict = parsed_result
            
            # Add tool metadata for easier parsing
            enhanced_result = {
                "tool_name": tool_name,
                "tool_execution_time": None,
                "result": result_dict
            }
            
            return json.dumps(enhanced_result, ensure_ascii=False, indent=2)
            
        except Exception as e:
            logger.error(f"Error creating tool message content for {tool_name}: {e}")
            # Fallback to original result
            return str(parsed_result)
    
    @staticmethod
    def _add_state_data_to_state_data(state_data, final_state_data):
        """
        Add structured data from conversation state to StateData object
        
        Args:
            state_data: StateData object to update
            final_state_data: Dictionary containing state data from conversation
        """
        try:
            # Add events from state
            state_events = final_state_data.get("events", [])
            if state_events:
                for event_dict in state_events:
                    event_obj = EventData(**event_dict)
                    state_data.add_event(event_obj)
                logger.info(f"✅ Added {len(state_events)} events from state to state_data")
            
            # Add places from state
            state_places = final_state_data.get("places", [])
            if state_places:
                for place_dict in state_places:
                    place_obj = PlaceData(**place_dict)
                    state_data.add_place(place_obj)
                logger.info(f"✅ Added {len(state_places)} places from state to state_data")
            
            # Add weather from state
            state_weather = final_state_data.get("weather", [])
            if state_weather:
                for weather_dict in state_weather:
                    weather_obj = WeatherData(**weather_dict)
                    state_data.add_weather(weather_obj)
                logger.info(f"✅ Added {len(state_weather)} weather entries from state to state_data")
            
            # Add routes from state
            state_routes = final_state_data.get("routes", [])
            if state_routes:
                for route_dict in state_routes:
                    route_obj = RouteData(**route_dict)
                    state_data.add_route(route_obj)
                logger.info(f"✅ Added {len(state_routes)} routes from state to state_data")
                
        except Exception as e:
            logger.error(f"Error adding state data to StateData: {e}")
