"""
Tools module for chat services.

This module contains all the tools that can be used by the LLM agents
in the chat system. Tools are organized by category for better maintainability.
"""

# Event-related tools
from .event_tools import (
    search_hk_events_tool,
    search_events_by_description_tool,
    select_event_tool,
    process_event_selection
)

# Place-related tools
from .place_search_tool import (
    search_places_tool,
    get_place_details_tool
)

# Weather-related tools
from .weather_tools import (
    get_weather_tool
)

# Web search tools (using LangChain)
from .langchain_web_tools import (
    web_search_tool,
    simple_google_search
)

# Route/map tools
from .route_tools import (
    generate_route_map_tool
)

# Event selection tools
from .event_selection_tool import (
    select_events_tool,
    get_event_details_tool,
    create_itinerary_tool
)

# Event creation tools
from .event_creation_tool import (
    create_event_tool,
    get_event_creation_form_tool,
    create_event_interactive_tool
)

# Trip planning tools
from .trip_planning_tool import (
    create_multi_day_trip_plan,
    get_hong_kong_attractions
)

# User events management tools
from .user_events_tool import (
    get_user_events_list_tool,
    add_event_to_user_list_tool,
    remove_event_from_user_list_tool
)

# Map control tools
from .map_control_tool import (
    control_map_tool,
    get_nearby_facilities_tool,
    suggest_route_optimization_tool
)

# Location permission tools
from .location_permission_tool import (
    handle_location_permission_tool,
    request_location_permission_tool
)

# Place search tools
from .place_search_tool import (
    search_places_tool,
    get_place_details_tool
)

# Configuration helpers
from .google_search_config import (
    GoogleSearchConfig,
    validate_google_search_setup,
    get_setup_instructions
)

# Export all tools for easy importing
__all__ = [
    # Event tools
    "search_hk_events_tool",
    "search_events_by_description_tool", 
    "select_event_tool",
    "process_event_selection",
    
    # Place tools
    "search_places_tool",
    
    # Weather tools
    "get_weather_tool",
    
    # Web tools
    "web_search_tool",
    "simple_google_search",
    
    # Route tools
    "generate_route_map_tool",
    
    # Event selection tools
    "select_events_tool",
    "get_event_details_tool",
    "create_itinerary_tool",
    
    # Event creation tools
    "create_event_tool",
    "get_event_creation_form_tool",
    "create_event_interactive_tool",
    
    # Trip planning tools
    "create_multi_day_trip_plan",
    "get_hong_kong_attractions",
    
    # User events management tools
    "get_user_events_list_tool",
    "add_event_to_user_list_tool",
    "remove_event_from_user_list_tool",
    
    # Map control tools
    "control_map_tool",
    "get_nearby_facilities_tool",
    "suggest_route_optimization_tool",
    
    # Location permission tools
    "handle_location_permission_tool",
    "request_location_permission_tool",
    
    # Place search tools
    "search_places_tool",
    "get_place_details_tool",
    
    # Configuration helpers
    "GoogleSearchConfig",
    "validate_google_search_setup",
    "get_setup_instructions"
]

# Tool registry for easy access
TOOLS = {
    "search_hk_events_tool": search_hk_events_tool,
    "search_events_by_description_tool": search_events_by_description_tool,
    "select_event_tool": select_event_tool,
    "process_event_selection": process_event_selection,
    "search_places_tool": search_places_tool,
    "get_place_details_tool": get_place_details_tool,
    "get_weather_tool": get_weather_tool,
    "web_search_tool": web_search_tool,
    "generate_route_map_tool": generate_route_map_tool,
    "select_events_tool": select_events_tool,
    "get_event_details_tool": get_event_details_tool,
    "create_itinerary_tool": create_itinerary_tool,
    "create_event_tool": create_event_tool,
    "get_event_creation_form_tool": get_event_creation_form_tool,
    "create_event_interactive_tool": create_event_interactive_tool,
    "create_multi_day_trip_plan": create_multi_day_trip_plan,
    "get_hong_kong_attractions": get_hong_kong_attractions,
    "get_user_events_list_tool": get_user_events_list_tool,
    "add_event_to_user_list_tool": add_event_to_user_list_tool,
    "remove_event_from_user_list_tool": remove_event_from_user_list_tool,
    "control_map_tool": control_map_tool,
    "get_nearby_facilities_tool": get_nearby_facilities_tool,
    "suggest_route_optimization_tool": suggest_route_optimization_tool,
    "handle_location_permission_tool": handle_location_permission_tool,
    "request_location_permission_tool": request_location_permission_tool,
    "search_places_tool": search_places_tool,
    "get_place_details_tool": get_place_details_tool
}
