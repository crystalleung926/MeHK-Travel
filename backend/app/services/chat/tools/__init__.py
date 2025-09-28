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

# Places around location tool
from .places_around_location_tool import (
    search_places_around_location_tool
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

# Route/map tools - removed hardcoded route_tools, using proper route recommendation tools instead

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

# Location permission tools (DEPRECATED - use starting location tools instead)
# from .location_permission_tool import (
#     handle_location_permission_tool,
#     request_location_permission_tool
# )

# Starting location tools
from .ask_starting_location_tool import (
    ask_starting_location_tool,
    handle_starting_location_choice_tool,
    geocode_starting_location_tool
)

# Direct location tools
from .handle_direct_location_tool import (
    handle_direct_location_tool,
    handle_location_with_coordinates_tool
)

# Route recommendation tools
from .generate_route_recommendations_tool import (
    generate_route_recommendations_tool
)

# Place search tools (already imported above, removing duplicate)

# Google Places API tools
from .google_places_tool import (
    search_nearby_facilities_tool
)

# Export all tools for easy importing
__all__ = [
    # Event tools
    "search_hk_events_tool",
    "search_events_by_description_tool", 
    "select_event_tool",
    "process_event_selection",
    
    # Place tools
    "search_places_around_location_tool",
    
    # Weather tools
    "get_weather_tool",
    
    # Web tools
    "web_search_tool",
    "simple_google_search",
    
    # Route tools - removed hardcoded route_tools
    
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
    
    # Starting location tools
    "ask_starting_location_tool",
    "handle_starting_location_choice_tool",
    "geocode_starting_location_tool",
    
    # Direct location tools
    "handle_direct_location_tool",
    "handle_location_with_coordinates_tool",
    
    # Route recommendation tools
    "generate_route_recommendations_tool",
    
    # Google Places API tools
    "search_nearby_facilities_tool",
    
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
    "search_places_around_location_tool": search_places_around_location_tool,
    "get_weather_tool": get_weather_tool,
    "web_search_tool": web_search_tool,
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
    # "handle_location_permission_tool": handle_location_permission_tool,  # DEPRECATED
    # "request_location_permission_tool": request_location_permission_tool,  # DEPRECATED
    "ask_starting_location_tool": ask_starting_location_tool,
    "handle_starting_location_choice_tool": handle_starting_location_choice_tool,
    "geocode_starting_location_tool": geocode_starting_location_tool,
    "handle_direct_location_tool": handle_direct_location_tool,
    "handle_location_with_coordinates_tool": handle_location_with_coordinates_tool,
    "generate_route_recommendations_tool": generate_route_recommendations_tool,
    "search_nearby_facilities_tool": search_nearby_facilities_tool
}
