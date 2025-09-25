from langchain_core.tools import tool
from typing import Dict, Any, List, Optional
import logging
import json

logger = logging.getLogger(__name__)


@tool
def search_hk_events_tool(query: str = "香港活動", event_type: str = "all", date: str = None) -> str:
    """Search for existing events, festivals, and activities in Hong Kong
    
    IMPORTANT: Use this tool when users want to DISCOVER existing events, not when they want to create their own event.
    Use this when users ask "what events are happening", "find events", "search for activities", or want to discover events.
    
    This tool first searches the internet for real-time events, then falls back to Milvus database.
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
                "max_results": 5, 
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
    """Search for existing events using natural language description
    
    IMPORTANT: Use this tool when users want to DISCOVER existing events, not when they want to create their own event.
    Use this when users ask "what events are happening", "find events", "search for activities", or want to discover events.
    
    This tool first searches the internet for real-time events, then falls back to Milvus database.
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
                "max_results": min(top_k, 5), 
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
def select_event_tool(events_json: str, selection_criteria: str = "") -> str:
    """Present events to user and allow them to select specific events
    
    Args:
        events_json: JSON string containing list of events from search results
        selection_criteria: Optional criteria to help filter events (e.g., "budget under 100", "family friendly")
    
    Returns:
        JSON string with selected events and user interaction prompt
    """
    logger.info(f"🔧 Executing select_event_tool with {len(events_json)} characters of events data")
    
    try:
        import json
        
        # Parse the events JSON
        events_data = json.loads(events_json)
        events = events_data.get("events", [])
        
        if not events:
            return json.dumps({
                "success": False,
                "message": "No events available for selection",
                "selected_events": []
            }, ensure_ascii=False, indent=2)
        
        # Create selection interface
        selection_prompt = f"🎯 **Event Selection Required**\n\n"
        selection_prompt += f"Found {len(events)} events. Please select which ones you'd like to add to your itinerary:\n\n"
        
        for i, event in enumerate(events, 1):
            selection_prompt += f"**{i}. {event.get('event_name', 'Unknown Event')}**\n"
            selection_prompt += f"   📅 Date: {event.get('date_start', 'TBD')}\n"
            selection_prompt += f"   📍 Location: {event.get('location', 'Hong Kong')}\n"
            selection_prompt += f"   💰 Price: {event.get('price', 'Free')}\n"
            selection_prompt += f"   📝 Description: {event.get('description', 'No description')[:100]}...\n\n"
        
        selection_prompt += f"**Instructions:**\n"
        selection_prompt += f"- Reply with the numbers of events you want (e.g., '1,3,5' or 'all')\n"
        selection_prompt += f"- Say 'none' if you don't want any of these events\n"
        if selection_criteria:
            selection_prompt += f"- Consider: {selection_criteria}\n"
        
        # Return the selection prompt and available events
        result = {
            "success": True,
            "requires_user_selection": True,
            "selection_prompt": selection_prompt,
            "available_events": events,
            "total_events": len(events),
            "selection_criteria": selection_criteria,
            "message": f"Please select from {len(events)} available events"
        }
        
        logger.info(f"✅ Event selection tool ready. {len(events)} events available for user selection")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except json.JSONDecodeError:
        logger.error("❌ Invalid JSON in events data")
        return json.dumps({
            "success": False,
            "error": "Invalid events data format",
            "message": "Unable to parse events for selection"
        }, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in select_event_tool: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error presenting events for selection"
        }, ensure_ascii=False, indent=2)


@tool
def process_event_selection(events_json: str, user_selection: str) -> str:
    """Process user's event selection and return selected events
    
    Args:
        events_json: JSON string containing available events
        user_selection: User's selection (e.g., "1,3,5", "all", "none")
    
    Returns:
        JSON string with selected events ready to add to itinerary
    """
    logger.info(f"🔧 Processing event selection: {user_selection}")
    
    try:
        import json
        
        # Parse the events JSON
        events_data = json.loads(events_json)
        events = events_data.get("events", [])
        
        if not events:
            return json.dumps({
                "success": False,
                "message": "No events available for selection",
                "selected_events": []
            }, ensure_ascii=False, indent=2)
        
        selected_events = []
        user_selection = user_selection.strip().lower()
        
        if user_selection == "none":
            selected_events = []
        elif user_selection == "all":
            selected_events = events
        else:
            # Parse comma-separated numbers
            try:
                selection_numbers = [int(x.strip()) for x in user_selection.split(",") if x.strip().isdigit()]
                for num in selection_numbers:
                    if 1 <= num <= len(events):
                        selected_events.append(events[num - 1])  # Convert to 0-based index
            except ValueError:
                return json.dumps({
                    "success": False,
                    "error": "Invalid selection format",
                    "message": "Please use numbers separated by commas (e.g., '1,3,5') or 'all' or 'none'",
                    "selected_events": []
                }, ensure_ascii=False, indent=2)
        
        # Prepare selected events for itinerary
        result = {
            "success": True,
            "selected_events": selected_events,
            "total_selected": len(selected_events),
            "message": f"Successfully selected {len(selected_events)} events for your itinerary"
        }
        
        if selected_events:
            result["ready_to_add"] = True
            result["summary"] = f"Selected events: {', '.join([event.get('event_name', 'Unknown') for event in selected_events])}"
        else:
            result["ready_to_add"] = False
            result["summary"] = "No events selected"
        
        logger.info(f"✅ Processed selection: {len(selected_events)} events selected")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except json.JSONDecodeError:
        logger.error("❌ Invalid JSON in events data")
        return json.dumps({
            "success": False,
            "error": "Invalid events data format",
            "message": "Unable to parse events for selection"
        }, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error processing event selection: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error processing your selection"
        }, ensure_ascii=False, indent=2)
