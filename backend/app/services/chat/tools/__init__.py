"""
Tools module for chat services.

This module contains all the tools that can be used by the LLM agents
in the chat system. Tools are organized by category for better maintainability.
"""

# Event-related tools
from .event_tools import (
    search_hk_events_tool,
    search_events_by_description_tool,
    select_event_tool
)

# Place-related tools
from .place_tools import (
    search_places_tool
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
    "search_places_tool": search_places_tool,
    "get_weather_tool": get_weather_tool,
    "web_search_tool": web_search_tool,
    "generate_route_map_tool": generate_route_map_tool,
    "select_events_tool": select_events_tool,
    "get_event_details_tool": get_event_details_tool,
    "create_itinerary_tool": create_itinerary_tool
}
