import json
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime

from ..models.state_data import StateData, WeatherData, EventData, PlaceData, RouteData, ToolExecutionResult

logger = logging.getLogger(__name__)


class StateDataParser:
    """Parser for extracting structured data from tool results"""
    
    @staticmethod
    def parse_tool_results(tool_results: List[Dict[str, Any]], conversation_id: str, session_id: str, user_id: str, existing_state: Dict[str, Any] = None) -> StateData:
        """Parse tool results into structured StateData"""
        state_data = StateData(
            conversation_id=conversation_id,
            session_id=session_id,
            user_id=user_id,
            timestamp=datetime.now()
        )
        
        for tool_result in tool_results:
            try:
                # Add tool execution result
                execution_result = ToolExecutionResult(
                    tool_name=tool_result.get("tool_name", "unknown"),
                    tool_call_id=tool_result.get("tool_call_id", ""),
                    success=tool_result.get("success", False),
                    raw_result=str(tool_result.get("result", ""))
                )
                state_data.add_tool_result(execution_result)
                
                # Parse specific tool results
                tool_name = tool_result.get("tool_name", "")
                raw_result = str(tool_result.get("result", ""))
                
                # Skip parsing if data already exists in state (to prevent duplicates)
                if existing_state:
                    if "event" in tool_name and existing_state.get("events"):
                        logger.info(f"⚠️ Skipping {tool_name} parsing - events already exist in state")
                        continue
                    elif "place" in tool_name and existing_state.get("places"):
                        logger.info(f"⚠️ Skipping {tool_name} parsing - places already exist in state")
                        continue
                    elif "weather" in tool_name and existing_state.get("weather"):
                        logger.info(f"⚠️ Skipping {tool_name} parsing - weather already exists in state")
                        continue
                    elif "route" in tool_name and existing_state.get("routes"):
                        logger.info(f"⚠️ Skipping {tool_name} parsing - routes already exist in state")
                        continue
                
                if "weather" in tool_name:
                    StateDataParser._parse_weather_result(state_data, raw_result)
                elif "event" in tool_name:
                    StateDataParser._parse_event_result(state_data, raw_result)
                elif "place" in tool_name:
                    StateDataParser._parse_place_result(state_data, raw_result)
                elif "route" in tool_name:
                    StateDataParser._parse_route_result(state_data, raw_result)
                    
            except Exception as e:
                logger.error(f"Error parsing tool result {tool_result.get('tool_name', 'unknown')}: {e}")
                continue
        
        return state_data
    
    @staticmethod
    def _parse_weather_result(state_data: StateData, raw_result: str):
        """Parse weather tool result"""
        try:
            # Handle error cases
            if "not available" in raw_result.lower() or "error" in raw_result.lower():
                logger.warning(f"Weather data not available: {raw_result}")
                return
            
            # Try to parse JSON result
            if raw_result.startswith('{'):
                weather_data = json.loads(raw_result)
                if weather_data.get("success", False):
                    weather_info = weather_data.get("weather", {})
                    location = weather_data.get("location", "Hong Kong")
                    
                    weather = WeatherData(
                        location=location,
                        temperature=weather_info.get("temperature"),
                        condition=weather_info.get("condition"),
                        humidity=weather_info.get("humidity"),
                        wind_speed=weather_info.get("wind_speed"),
                        wind_direction=weather_info.get("wind_direction"),
                        precipitation_probability=weather_info.get("precipitation_probability"),
                        summary=weather_data.get("summary", ""),
                        warnings=weather_data.get("warnings", [])
                    )
                    state_data.add_weather(weather)
        except Exception as e:
            logger.error(f"Error parsing weather result: {e}")
    
    @staticmethod
    def _parse_event_result(state_data: StateData, raw_result: str):
        """Parse event tool result"""
        try:
            # Handle both JSON string and Python dict string representations
            if raw_result.startswith('{'):
                # Try to parse as JSON first
                try:
                    event_data = json.loads(raw_result)
                except json.JSONDecodeError:
                    # If JSON parsing fails, try to parse as Python dict string
                    import ast
                    event_data = ast.literal_eval(raw_result)
                
                if event_data.get("success", False):
                    # Check for single event_data field (create_event_tool)
                    if "event_data" in event_data:
                        event = event_data["event_data"]
                        event_obj = EventData(
                            event_name=event.get("event_name", ""),
                            event_type=event.get("event_type", "all"),
                            date_start=event.get("date_start", ""),
                            date_end=event.get("date_end"),
                            time=event.get("time_start"),  # Use time_start instead of time
                            location=event.get("location", ""),
                            address=event.get("address"),
                            price=str(event.get("price", 0)) if event.get("price") is not None else None,
                            description=event.get("search_text") or event.get("description"),
                            url=event.get("url"),
                            website=event.get("website"),
                            source=event.get("source", "user_created"),
                            latitude=event.get("latitude"),
                            longitude=event.get("longitude")
                        )
                        state_data.add_event(event_obj)
                    
                    # Check for events array (search tools)
                    elif "events" in event_data:
                        events = event_data.get("events", [])
                        for event in events:
                            event_obj = EventData(
                                event_name=event.get("event_name", ""),
                                event_type=event.get("event_type", "all"),
                                date_start=event.get("date_start", ""),
                                date_end=event.get("date_end"),
                                time=event.get("time"),
                                location=event.get("location", ""),
                                address=event.get("address"),
                                price=event.get("price"),
                                description=event.get("description"),
                                url=event.get("url"),
                                website=event.get("website"),
                                source=event.get("source", "unknown"),
                                latitude=event.get("latitude"),
                                longitude=event.get("longitude")
                            )
                            state_data.add_event(event_obj)
        except Exception as e:
            logger.error(f"Error parsing event result: {e}")
    
    @staticmethod
    def _parse_place_result(state_data: StateData, raw_result: str):
        """Parse place tool result"""
        try:
            if raw_result.startswith('{'):
                place_data = json.loads(raw_result)
                if place_data.get("success", False):
                    places = place_data.get("places", [])
                    for place in places:
                        place_obj = PlaceData(
                            name=place.get("name", ""),
                            address=place.get("address", ""),
                            description=place.get("description"),
                            rating=place.get("rating"),
                            price_level=place.get("price_level"),
                            place_type=place.get("place_type"),
                            url=place.get("url"),
                            website=place.get("website"),
                            latitude=place.get("latitude"),
                            longitude=place.get("longitude"),
                            opening_hours=place.get("opening_hours"),
                            photos=place.get("photos", [])
                        )
                        state_data.add_place(place_obj)
        except Exception as e:
            logger.error(f"Error parsing place result: {e}")
    
    @staticmethod
    def _parse_route_result(state_data: StateData, raw_result: str):
        """Parse route tool result"""
        try:
            if raw_result.startswith('{'):
                route_data = json.loads(raw_result)
                if route_data.get("success", False):
                    routes = route_data.get("routes", [])
                    for route in routes:
                        route_obj = RouteData(
                            route_id=route.get("route_id", ""),
                            name=route.get("name", ""),
                            description=route.get("description"),
                            total_distance=route.get("total_distance"),
                            total_duration=route.get("total_duration"),
                            transportation_mode=route.get("transportation_mode", "walking"),
                            waypoints=route.get("waypoints", []),
                            polyline=route.get("polyline"),
                            map_url=route.get("map_url")
                        )
                        state_data.add_route(route_obj)
        except Exception as e:
            logger.error(f"Error parsing route result: {e}")
    
    @staticmethod
    def create_empty_state(conversation_id: str, session_id: str, user_id: str) -> StateData:
        """Create an empty state data object"""
        return StateData(
            conversation_id=conversation_id,
            session_id=session_id,
            user_id=user_id,
            timestamp=datetime.now()
        )


