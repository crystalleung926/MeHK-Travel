import json
import ast
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime

from ..models.state_data import StateData, WeatherData, EventData, PlaceData, RouteData, ToolExecutionResult, GooglePlacesResponse, GooglePlaceData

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
                
                # Skip parsing only if we've already processed this exact tool result
                # (Don't skip just because similar data exists - we want to parse fresh tool results)
                tool_call_id = tool_result.get("tool_call_id", "")
                if existing_state and tool_call_id:
                    # Check if this specific tool call was already processed
                    existing_tool_results = existing_state.get("tool_results", [])
                    if any(tr.get("tool_call_id") == tool_call_id for tr in existing_tool_results):
                        logger.info(f"⚠️ Skipping {tool_name} parsing - tool call {tool_call_id} already processed")
                        continue
                
                if "weather" in tool_name:
                    StateDataParser._parse_weather_result(state_data, raw_result)
                elif "event" in tool_name:
                    StateDataParser._parse_event_result(state_data, raw_result)
                elif "google_places" in tool_name or "search_nearby_facilities" in tool_name:
                    logger.info(f"🔧 Parsing Google Places result from {tool_name}")
                    logger.debug(f"Raw result: {raw_result[:200]}...")
                    StateDataParser._parse_google_places_result(state_data, raw_result)
                elif "place" in tool_name or "facilities" in tool_name:
                    logger.info(f"🔧 Parsing place result from {tool_name}")
                    logger.debug(f"Raw result: {raw_result[:200]}...")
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
            logger.info(f"🔧 _parse_place_result called with raw_result length: {len(raw_result)}")
            # Parse raw_result into a dict (support JSON or Python dict string)
            place_data = None
            if isinstance(raw_result, str):
                try:
                    place_data = json.loads(raw_result)
                except Exception:
                    try:
                        place_data = ast.literal_eval(raw_result)
                    except Exception as e:
                        logger.error(f"❌ Failed to parse place result as JSON or Python dict: {e}")
                        return
            elif isinstance(raw_result, dict):
                place_data = raw_result
            else:
                logger.warning("⚠️ Unsupported raw_result type for place parsing")
                return

            logger.info(f"🔧 Parsed place data, success: {place_data.get('success')}, has keys: {list(place_data.keys())}")
            if place_data.get("success", False):
                # Case 1: Standard 'places' array
                if "places" in place_data:
                    places = place_data.get("places", [])
                    logger.info(f"🔧 Processing {len(places)} places")
                    for place in places:
                        # Handle different place data structures
                        position = place.get("position", {})
                        latitude = position.get("lat") if position else place.get("latitude")
                        longitude = position.get("lng") if position else place.get("longitude")
                        
                        place_obj = PlaceData(
                            name=place.get("name", ""),
                            address=place.get("address", ""),
                            description=place.get("description"),
                            rating=place.get("rating"),
                            price_level=place.get("price_level") or place.get("priceLevel"),
                            place_type=place.get("place_type") or place.get("category"),
                            url=place.get("url"),
                            website=place.get("website"),
                            latitude=latitude,
                            longitude=longitude,
                            opening_hours=place.get("opening_hours"),
                            photos=place.get("photos", [])
                        )
                        state_data.add_place(place_obj)
                        logger.info(f"✅ Added place: {place_obj.name} at ({latitude}, {longitude})")
                # Case 2: Facilities object with category arrays (e.g., shelters)
                elif "facilities" in place_data and isinstance(place_data["facilities"], dict):
                    total_added = 0
                    facilities = place_data["facilities"]
                    for category, items in facilities.items():
                        if not isinstance(items, list):
                            continue
                        for item in items:
                            position = item.get("position", {})
                            latitude = position.get("lat") if position else None
                            longitude = position.get("lng") if position else None
                            distance = item.get("distance")
                            item_type = item.get("type") or category
                            description = None
                            if distance is not None:
                                try:
                                    description = f"Distance: {int(distance)}m"
                                except Exception:
                                    description = f"Distance: {distance}m"
                            place_obj = PlaceData(
                                name=item.get("name", ""),
                                address=item.get("address", ""),
                                description=description,
                                rating=None,
                                price_level=None,
                                place_type=item_type,
                                url=item.get("url"),
                                website=item.get("website"),
                                latitude=latitude,
                                longitude=longitude,
                                opening_hours=item.get("opening_hours"),
                                photos=[]
                            )
                            state_data.add_place(place_obj)
                            total_added += 1
                    logger.info(f"✅ Added {total_added} facilities as places")
            
            logger.info(f"✅ Total places in state_data: {len(state_data.places)}")
        except Exception as e:
            logger.error(f"Error parsing place result: {e}")
    
    @staticmethod
    def _parse_google_places_result(state_data: StateData, raw_result: str):
        """Parse Google Places tool result"""
        try:
            logger.info(f"🔧 _parse_google_places_result called with raw_result length: {len(raw_result)}")
            
            # Parse raw_result into a dict (support JSON or Python dict string)
            places_data = None
            if isinstance(raw_result, str):
                try:
                    places_data = json.loads(raw_result)
                except Exception:
                    try:
                        places_data = ast.literal_eval(raw_result)
                    except Exception as e:
                        logger.error(f"❌ Failed to parse Google Places result as JSON or Python dict: {e}")
                        return
            elif isinstance(raw_result, dict):
                places_data = raw_result
            else:
                logger.warning("⚠️ Unsupported raw_result type for Google Places parsing")
                return

            logger.info(f"🔧 Parsed Google Places data, success: {places_data.get('success')}, has keys: {list(places_data.keys())}")
            
            if places_data.get("success", False):
                try:
                    # Create GooglePlacesResponse object for validation
                    google_response = GooglePlacesResponse(**places_data)
                    
                    logger.info(f"🔧 Processing {len(google_response.places)} Google Places")
                    
                    # Convert each Google Place to PlaceData and add to state
                    for google_place in google_response.places:
                        try:
                            place_data = google_place.to_place_data()
                            state_data.add_place(place_data)
                            logger.info(f"✅ Added Google Place: {place_data.name} at ({place_data.latitude}, {place_data.longitude})")
                        except Exception as e:
                            logger.error(f"❌ Error converting Google Place {google_place.name}: {e}")
                            continue
                    
                except Exception as e:
                    logger.error(f"❌ Error creating GooglePlacesResponse object: {e}")
                    # Fallback to manual parsing if Pydantic validation fails
                    places = places_data.get("places", [])
                    logger.info(f"🔧 Fallback: Processing {len(places)} places manually")
                    
                    for place in places:
                        try:
                            # Handle different place data structures from Google Places API
                            position = place.get("position", {})
                            latitude = position.get("lat") if position else place.get("latitude")
                            longitude = position.get("lng") if position else place.get("longitude")
                            
                            place_obj = PlaceData(
                                place_id=place.get("id", ""),
                                name=place.get("name", ""),
                                address=place.get("address", ""),
                                description=place.get("description"),
                                rating=place.get("rating"),
                                price_level=str(place.get("priceLevel")) if place.get("priceLevel") is not None else None,
                                place_type=place.get("category"),
                                website=place.get("website"),
                                phone=place.get("phone"),
                                latitude=latitude,
                                longitude=longitude,
                                distance=place.get("distance"),
                                open_now=place.get("open_now"),
                                photos=place.get("photos", [])
                            )
                            state_data.add_place(place_obj)
                            logger.info(f"✅ Added Google Place (fallback): {place_obj.name} at ({latitude}, {longitude})")
                        except Exception as e:
                            logger.error(f"❌ Error processing place in fallback mode: {e}")
                            continue
            
            logger.info(f"✅ Total places in state_data after Google Places: {len(state_data.places)}")
        except Exception as e:
            logger.error(f"Error parsing Google Places result: {e}")
    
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


