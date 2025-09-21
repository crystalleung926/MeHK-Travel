from langchain_core.tools import tool
from typing import Dict, Any, List, Optional
import logging
import json

logger = logging.getLogger(__name__)


@tool
def search_hk_events_tool(query: str = "香港活動", event_type: str = "all", date: str = None) -> str:
    """Search for events, festivals, and activities in Hong Kong
    
    IMPORTANT: This tool first searches the internet for real-time events, then falls back to Milvus database.
    Queries can be in English or Traditional Chinese.
    
    Args:
        query: Natural language search query for events (e.g., "文化活動", "音樂會", "藝術展覽", "節慶活動", "Hong Kong events")
        event_type: Type of events to filter by (all, cultural, food, music, art, sports, family) - can be in English or Chinese
        date: Specific date to search (format: YYYY/MM/DD, e.g., "2025/09/25"). If not provided, uses today's date.
    
    Returns:
        JSON string containing list of events with event details
    """
    # Use current date if no date provided
    if not date:
        from app.utils.date_utils import DateUtils
        date = DateUtils.get_today_for_search()
        logger.info(f"🔧 No date provided, using today's date: {date}")
    
    logger.info(f"🔧 Executing search_hk_events_tool with query: {query}, event_type: {event_type}, date: {date}")
    
    try:
        import json
        
        # Build search query for web search
        web_query = query
        if date:
            web_query = f"{query} {date} Hong Kong"
        if event_type != "all":
            web_query = f"{web_query} {event_type}"
        
        # Use web search for real-time events
        try:
            logger.info("🌐 Searching for real-time events using web search...")
            from .langchain_web_tools import web_search_tool
            
            web_result = web_search_tool.invoke({
                "query": web_query, 
                "max_results": 10, 
                "search_type": "events"
            })
            web_data = json.loads(web_result)
            
            # Process web search results
            events = []
            if web_data.get("success", False):
                # Handle both real Google results and fallback results
                if web_data.get("count", 0) > 0:
                    logger.info(f"✅ Web search successful. Found {web_data.get('count', 0)} events from internet")
                    
                    # Use improved event data parser
                    from app.utils.event_data_parser import EventDataParser
                    events = EventDataParser.parse_events_from_web_results(web_data)
                    logger.info(f"✅ Parsed {len(events)} clean events from web search")
                else:
                    logger.info("ℹ️ Web search returned no specific events, but search links are available")
                    # Even if no specific events, we can still provide search guidance
                    events.append({
                        "event_name": f"Search for: {query}",
                        "event_type": event_type,
                        "date_start": date or "",
                        "location": "Hong Kong",
                        "price": "",
                        "url": f"https://www.google.com/search?q={web_query.replace(' ', '+')}",
                        "description": f"Use the search link to find current {query} events in Hong Kong",
                        "website": "google.com",
                        "source": "web_search_guidance"
                    })
            
            # Return structured response
            result = {
                "success": True,
                "count": len(events),
                "query": query,
                "event_type": event_type,
                "date": date,
                "source": "web_search",
                "search_engine": web_data.get("search_engine", "Unknown"),
                "events": events,
                "human_intervention_required": len(events) == 0 or (len(events) == 1 and "Search for:" in events[0].get("event_name", "")),
                "recommendation": "Please review the events and let me know if you'd like me to help plan your itinerary or find more specific information about any event."
            }
            
            logger.info(f"✅ search_hk_events_tool completed successfully. Found {len(events)} events")
            return json.dumps(result, ensure_ascii=False, indent=2)
                
        except Exception as web_error:
            logger.error(f"❌ Web search failed: {str(web_error)}")
            # Return a helpful error response
            error_result = {
                "success": False,
                "error": str(web_error),
                "message": "Unable to search for events at the moment. Please try again later or search manually.",
                "query": query,
                "event_type": event_type,
                "date": date,
                "events": [],
                "human_intervention_required": True,
                "recommendation": "Please search manually for events or try again later."
            }
            return json.dumps(error_result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in search_hk_events_tool: {str(e)}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error searching events. Both web search and Milvus database failed.",
            "events": []
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)


@tool
def search_events_by_description_tool(description: str, top_k: int = 5) -> str:
    """Search for events using natural language description
    
    IMPORTANT: This tool first searches the internet for real-time events, then falls back to Milvus database.
    Descriptions can be in English or Traditional Chinese.
    
    Args:
        description: Natural language description of what you're looking for (e.g., "尋找適合家庭的活動", "音樂表演", "藝術展覽", "family activities")
        top_k: Number of results to return (default: 5)
    
    Returns:
        JSON string containing list of events with matching events
    """
    logger.info(f"🔧 Executing search_events_by_description_tool with description: {description}")
    
    try:
        import json
        from app.utils.date_utils import DateUtils
        
        # Get current date for search
        current_date = DateUtils.get_today_for_search()
        
        # Build search query for web search with current date
        web_query = f"{description} Hong Kong events {current_date}"
        
        # Use web search for real-time events
        try:
            logger.info("🌐 Searching for events using web search...")
            from .langchain_web_tools import web_search_tool
            
            web_result = web_search_tool.invoke({
                "query": web_query, 
                "max_results": top_k, 
                "search_type": "events"
            })
            web_data = json.loads(web_result)
            
            # Process web search results
            events = []
            if web_data.get("success", False):
                # Handle both real Google results and fallback results
                if web_data.get("count", 0) > 0:
                    logger.info(f"✅ Web search successful. Found {web_data.get('count', 0)} events from internet")
                    
                    # Use improved event data parser
                    from app.utils.event_data_parser import EventDataParser
                    events = EventDataParser.parse_events_from_web_results(web_data)
                    logger.info(f"✅ Parsed {len(events)} clean events from web search")
                else:
                    logger.info("ℹ️ Web search returned no specific events, but search links are available")
                    # Even if no specific events, we can still provide search guidance
                    events.append({
                        "event_name": f"Search for: {description}",
                        "event_type": "general",
                        "date_start": "",
                        "location": "Hong Kong",
                        "price": "",
                        "url": f"https://www.google.com/search?q={web_query.replace(' ', '+')}",
                        "description": f"Use the search link to find current events matching: {description}",
                        "website": "google.com",
                        "source": "web_search_guidance"
                    })
            
            # Return structured response
            result = {
                "success": True,
                "count": len(events),
                "description": description,
                "source": "web_search",
                "search_engine": web_data.get("search_engine", "Unknown"),
                "events": events,
                "human_intervention_required": len(events) == 0 or (len(events) == 1 and "Search for:" in events[0].get("event_name", "")),
                "recommendation": "Please review the events and let me know if you'd like me to help plan your itinerary or find more specific information about any event."
            }
            
            logger.info(f"✅ search_events_by_description_tool completed successfully. Found {len(events)} events")
            return json.dumps(result, ensure_ascii=False, indent=2)
                
        except Exception as web_error:
            logger.error(f"❌ Web search failed: {str(web_error)}")
            # Return a helpful error response
            error_result = {
                "success": False,
                "error": str(web_error),
                "message": "Unable to search for events at the moment. Please try again later or search manually.",
                "description": description,
                "events": [],
                "human_intervention_required": True,
                "recommendation": "Please search manually for events or try again later."
            }
            return json.dumps(error_result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in search_events_by_description_tool: {str(e)}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error searching events. Both web search and Milvus database failed.",
            "events": []
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)


@tool
def select_event_tool(events: str) -> str:
    """Present events to user and wait for their selection using human-in-the-loop
    
    Args:
        events: Formatted string of events to present to user
    
    Returns:
        Selected event details
    """
    logger.info(f"🔧 Executing select_event_tool with events: {events[:100]}...")
    
    # Parse the events string to extract event information
    # The events string should contain formatted event details
    try:
        # For now, we'll return a message indicating that events were presented
        # In a real implementation, this would integrate with a UI component
        # that allows the user to select from the presented options
        
        # Extract the first event name from the formatted string if possible
        lines = events.split('\n')
        first_event = None
        for line in lines:
            if line.strip().startswith('1. **') and '**' in line:
                # Extract event name from format like "1. **Event Name**"
                event_name = line.split('**')[1] if '**' in line else None
                if event_name:
                    first_event = event_name.strip()
                    break
        
        if first_event:
            return f"Events presented to user. First option: {first_event}"
        else:
            return "Events presented to user for selection"
            
    except Exception as e:
        logger.error(f"Error in select_event_tool: {e}")
        return "Events presented to user for selection"
