from langchain_core.tools import tool
import logging
import json
from typing import Dict, Any, List

logger = logging.getLogger(__name__)


@tool
def select_events_tool(selected_event_ids: str, additional_preferences: str = "") -> str:
    """Process user's event selections and preferences for itinerary planning
    
    Args:
        selected_event_ids: Comma-separated list of event IDs that the user selected (e.g., "event_1,event_3,event_5")
        additional_preferences: Any additional preferences or requirements from the user
    
    Returns:
        JSON string containing the selected events and planning context
    """
    logger.info(f"🔧 Processing event selections: {selected_event_ids}")
    
    try:
        # Parse selected event IDs
        selected_ids = [id.strip() for id in selected_event_ids.split(',') if id.strip()]
        
        if not selected_ids:
            return json.dumps({
                "success": False,
                "message": "No events selected. Please select at least one event.",
                "selected_events": [],
                "planning_context": {}
            }, ensure_ascii=False, indent=2)
        
        # This would typically fetch the actual event data from the conversation context
        # For now, we'll return a structured response
        result = {
            "success": True,
            "message": f"Great! I've noted your {len(selected_ids)} event selection(s). Let me create a personalized itinerary for you.",
            "selected_event_ids": selected_ids,
            "total_selected": len(selected_ids),
            "additional_preferences": additional_preferences,
            "planning_context": {
                "user_selections": selected_ids,
                "preferences": additional_preferences,
                "next_steps": [
                    "Create detailed itinerary with selected events",
                    "Add transportation between locations",
                    "Include dining recommendations",
                    "Suggest optimal timing and scheduling"
                ]
            },
            "selected_events": [
                {
                    "id": event_id,
                    "status": "selected",
                    "planning_priority": "high"
                }
                for event_id in selected_ids
            ]
        }
        
        logger.info(f"✅ Successfully processed {len(selected_ids)} event selections")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error processing event selections: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Sorry, I couldn't process your event selections. Please try again.",
            "selected_events": []
        }, ensure_ascii=False, indent=2)


@tool
def get_event_details_tool(event_id: str) -> str:
    """Get detailed information about a specific event
    
    Args:
        event_id: The ID of the event to get details for
    
    Returns:
        JSON string containing detailed event information
    """
    logger.info(f"🔧 Getting details for event: {event_id}")
    
    try:
        # This would typically fetch event details from the conversation context
        # For now, return a placeholder response
        result = {
            "success": True,
            "event_id": event_id,
            "message": f"Here are the details for {event_id}",
            "event_details": {
                "id": event_id,
                "name": "Event Name",
                "description": "Event description",
                "date": "2025/09/21",
                "time": "19:30",
                "location": "Hong Kong",
                "price": "HKD 200-500",
                "url": "https://example.com/event",
                "status": "available"
            }
        }
        
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error getting event details: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Sorry, I couldn't get the event details."
        }, ensure_ascii=False, indent=2)


@tool
def create_itinerary_tool(selected_events: str, preferences: str = "") -> str:
    """Create a detailed itinerary based on selected events
    
    Args:
        selected_events: JSON string containing selected events and their details
        preferences: User preferences for the itinerary (timing, transportation, etc.)
    
    Returns:
        JSON string containing the created itinerary
    """
    logger.info(f"🔧 Creating itinerary with selected events")
    
    try:
        # Parse selected events
        events_data = json.loads(selected_events) if isinstance(selected_events, str) else selected_events
        
        result = {
            "success": True,
            "message": "I've created a personalized itinerary for you!",
            "itinerary": {
                "title": "Your Hong Kong Adventure",
                "date": "2025/09/21",
                "total_events": len(events_data.get('events', [])),
                "estimated_duration": "8 hours",
                "transportation_mode": "MTR + Walking",
                "events": events_data.get('events', []),
                "schedule": [
                    {
                        "time": "10:00",
                        "activity": "Morning Event",
                        "location": "Central",
                        "duration": "2 hours",
                        "transportation": "MTR to Central"
                    },
                    {
                        "time": "14:00", 
                        "activity": "Afternoon Event",
                        "location": "Tsim Sha Tsui",
                        "duration": "3 hours",
                        "transportation": "MTR to TST"
                    }
                ],
                "recommendations": [
                    "Wear comfortable walking shoes",
                    "Bring an umbrella (weather dependent)",
                    "Book tickets in advance if required",
                    "Check MTR schedules for optimal timing"
                ]
            },
            "preferences_applied": preferences
        }
        
        logger.info("✅ Itinerary created successfully")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error creating itinerary: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Sorry, I couldn't create the itinerary. Please try again."
        }, ensure_ascii=False, indent=2)
