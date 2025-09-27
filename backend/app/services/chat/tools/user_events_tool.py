"""
User Events Management Tool

This tool provides functionality to retrieve, manage, and organize user's planned events.
"""

from langchain_core.tools import tool
from typing import Dict, Any, List, Optional
import logging
import json
from datetime import datetime, date
import os

logger = logging.getLogger(__name__)

# For now, we'll use a simple in-memory storage
# In production, this should be connected to a proper database
_user_events_storage = {}

@tool
def get_user_events_list_tool(
    user_id: str = "default_user",
    date_filter: Optional[str] = None,
    event_type_filter: Optional[str] = None,
    include_completed: bool = False
) -> str:
    """Get user's planned events list with optional filtering
    
    IMPORTANT: Use this tool when users ask "show my events", "what's on my schedule", 
    "my planned events", "my itinerary", or want to see their event list.
    
    Args:
        user_id: User identifier (defaults to "default_user")
        date_filter: Filter events by specific date (format: YYYY/MM/DD or YYYY-MM-DD)
        event_type_filter: Filter by event type (cultural, music, sports, food, art, family, etc.)
        include_completed: Whether to include past/completed events (default: False)
    
    Returns:
        JSON string containing user's events list with event details
    """
    logger.info(f"🔧 Executing get_user_events_list_tool for user: {user_id}")
    
    try:
        # Get user's events from storage
        user_events = _user_events_storage.get(user_id, [])
        
        # Apply filters
        filtered_events = []
        current_date = datetime.now().date()
        
        for event in user_events:
            # Date filter
            if date_filter:
                event_date_str = event.get('date_start', '')
                if event_date_str:
                    try:
                        # Handle both YYYY/MM/DD and YYYY-MM-DD formats
                        if '/' in event_date_str:
                            event_date = datetime.strptime(event_date_str, '%Y/%m/%d').date()
                        else:
                            event_date = datetime.strptime(event_date_str, '%Y-%m-%d').date()
                        
                        filter_date = datetime.strptime(date_filter.replace('-', '/'), '%Y/%m/%d').date()
                        if event_date != filter_date:
                            continue
                    except ValueError:
                        logger.warning(f"Invalid date format in event: {event_date_str}")
                        continue
            
            # Event type filter
            if event_type_filter:
                if event.get('event_type', '').lower() != event_type_filter.lower():
                    continue
            
            # Completed events filter
            if not include_completed:
                event_date_str = event.get('date_start', '')
                if event_date_str:
                    try:
                        if '/' in event_date_str:
                            event_date = datetime.strptime(event_date_str, '%Y/%m/%d').date()
                        else:
                            event_date = datetime.strptime(event_date_str, '%Y-%m-%d').date()
                        
                        if event_date < current_date:
                            continue
                    except ValueError:
                        logger.warning(f"Invalid date format in event: {event_date_str}")
                        continue
            
            filtered_events.append(event)
        
        # Sort events by date and time
        filtered_events.sort(key=lambda x: (
            x.get('date_start', ''),
            x.get('time_start', '00:00')
        ))
        
        # Prepare response
        result = {
            "success": True,
            "message": f"Found {len(filtered_events)} events in your schedule",
            "user_id": user_id,
            "total_events": len(filtered_events),
            "events": filtered_events,
            "filters_applied": {
                "date_filter": date_filter,
                "event_type_filter": event_type_filter,
                "include_completed": include_completed
            },
            "summary": {
                "upcoming_events": len([e for e in filtered_events if e.get('date_start', '') >= current_date.strftime('%Y/%m/%d')]),
                "events_by_type": _count_events_by_type(filtered_events),
                "date_range": _get_date_range(filtered_events)
            }
        }
        
        logger.info(f"✅ get_user_events_list_tool completed successfully. Found {len(filtered_events)} events")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in get_user_events_list_tool: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error retrieving user events"
        }, ensure_ascii=False, indent=2)


@tool
def add_event_to_user_list_tool(
    user_id: str = "default_user",
    event_name: str = "",
    event_type: str = "",
    date_start: str = "",
    location: str = "",
    date_end: Optional[str] = None,
    time_start: Optional[str] = None,
    time_end: Optional[str] = None,
    price: float = 0.0,
    description: Optional[str] = None,
    url: Optional[str] = None,
    coordinates: Optional[Dict[str, float]] = None
) -> str:
    """Add an event to user's planned events list
    
    IMPORTANT: Use this tool when users want to add events to their personal schedule.
    This is different from create_event_tool which creates public events.
    
    Args:
        user_id: User identifier (defaults to "default_user")
        event_name: Name of the event
        event_type: Type of event (cultural, music, sports, food, art, family, etc.)
        date_start: Start date (format: YYYY/MM/DD)
        location: Event location
        date_end: End date if different from start date (optional)
        time_start: Start time (format: HH:MM)
        time_end: End time (format: HH:MM)
        price: Event price in HKD (default: 0.0)
        description: Event description (optional)
        url: Event URL (optional)
        coordinates: Event coordinates (optional)
    
    Returns:
        JSON string confirming event addition
    """
    logger.info(f"🔧 Executing add_event_to_user_list_tool for user: {user_id}")
    
    try:
        # Create event object
        event = {
            "event_id": f"user_{user_id}_{int(datetime.now().timestamp())}",
            "event_name": event_name,
            "event_type": event_type,
            "date_start": date_start,
            "date_end": date_end,
            "time_start": time_start,
            "time_end": time_end,
            "location": location,
            "price": price,
            "description": description,
            "url": url,
            "coordinates": coordinates,
            "created_at": datetime.now().isoformat(),
            "user_id": user_id
        }
        
        # Add to user's events
        if user_id not in _user_events_storage:
            _user_events_storage[user_id] = []
        
        _user_events_storage[user_id].append(event)
        
        # Prepare response
        result = {
            "success": True,
            "message": f"Event '{event_name}' added to your schedule",
            "event_id": event["event_id"],
            "event_data": event,
            "total_events": len(_user_events_storage[user_id])
        }
        
        logger.info(f"✅ add_event_to_user_list_tool completed successfully. Event: {event_name}")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in add_event_to_user_list_tool: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error adding event to user list"
        }, ensure_ascii=False, indent=2)


@tool
def remove_event_from_user_list_tool(
    user_id: str = "default_user",
    event_id: str = ""
) -> str:
    """Remove an event from user's planned events list
    
    Args:
        user_id: User identifier (defaults to "default_user")
        event_id: ID of the event to remove
    
    Returns:
        JSON string confirming event removal
    """
    logger.info(f"🔧 Executing remove_event_from_user_list_tool for user: {user_id}")
    
    try:
        if user_id not in _user_events_storage:
            return json.dumps({
                "success": False,
                "message": "No events found for this user"
            }, ensure_ascii=False, indent=2)
        
        # Find and remove event
        user_events = _user_events_storage[user_id]
        event_to_remove = None
        
        for i, event in enumerate(user_events):
            if event.get('event_id') == event_id:
                event_to_remove = user_events.pop(i)
                break
        
        if event_to_remove:
            result = {
                "success": True,
                "message": f"Event '{event_to_remove.get('event_name', 'Unknown')}' removed from your schedule",
                "removed_event": event_to_remove,
                "total_events": len(user_events)
            }
        else:
            result = {
                "success": False,
                "message": f"Event with ID '{event_id}' not found"
            }
        
        logger.info(f"✅ remove_event_from_user_list_tool completed successfully")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in remove_event_from_user_list_tool: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error removing event from user list"
        }, ensure_ascii=False, indent=2)


def _count_events_by_type(events: List[Dict[str, Any]]) -> Dict[str, int]:
    """Count events by type"""
    type_counts = {}
    for event in events:
        event_type = event.get('event_type', 'unknown')
        type_counts[event_type] = type_counts.get(event_type, 0) + 1
    return type_counts


def _get_date_range(events: List[Dict[str, Any]]) -> Dict[str, str]:
    """Get the date range of events"""
    if not events:
        return {"start": None, "end": None}
    
    dates = [event.get('date_start', '') for event in events if event.get('date_start')]
    if not dates:
        return {"start": None, "end": None}
    
    dates.sort()
    return {"start": dates[0], "end": dates[-1]}


# Helper function to get all user events (for testing/debugging)
def get_all_user_events(user_id: str = "default_user") -> List[Dict[str, Any]]:
    """Get all events for a user (helper function)"""
    return _user_events_storage.get(user_id, [])


# Helper function to clear user events (for testing/debugging)
def clear_user_events(user_id: str = "default_user") -> None:
    """Clear all events for a user (helper function)"""
    _user_events_storage[user_id] = []


