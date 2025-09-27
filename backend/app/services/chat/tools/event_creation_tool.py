from langchain_core.tools import tool
from typing import Dict, Any, Optional
import logging
import json
from datetime import datetime, date
from app.utils.event_model import EventModel
# Removed hardcoded transportation model - using web search instead

logger = logging.getLogger(__name__)


def _serialize_event_data(data: dict) -> dict:
    """Serialize event data to make it JSON-compatible"""
    serialized = {}
    for key, value in data.items():
        if isinstance(value, datetime):
            serialized[key] = value.isoformat()
        elif isinstance(value, date):
            serialized[key] = value.isoformat()
        else:
            serialized[key] = value
    return serialized


def _ask_for_missing_fields(missing_fields: list, current_data: dict) -> str:
    """Ask the user for missing required fields"""
    
    field_descriptions = {
        "event_name": {
            "label": "Event Name",
            "description": "What is the name of your event?",
            "example": "Hong Kong Art Festival 2024",
            "format": "Any text"
        },
        "event_type": {
            "label": "Event Type",
            "description": "What type of event is this?",
            "example": "cultural",
            "format": "One of: cultural, music, sports, food, art, family, business, educational, entertainment"
        },
        "date_start": {
            "label": "Start Date",
            "description": "When does your event start?",
            "example": "2024/12/25",
            "format": "YYYY/MM/DD"
        },
        "location": {
            "label": "Location",
            "description": "Where will your event take place?",
            "example": "Hong Kong Cultural Centre, Tsim Sha Tsui",
            "format": "Address or venue name"
        }
    }
    
    # Create a user-friendly message asking for missing fields
    questions = []
    for field in missing_fields:
        if field in field_descriptions:
            desc = field_descriptions[field]
            questions.append(f"**{desc['label']}**: {desc['description']}\n   Example: {desc['example']}\n   Format: {desc['format']}")
    
    # Show what we already have
    provided_fields = []
    for field, value in current_data.items():
        if value and str(value).strip() and field in field_descriptions:
            provided_fields.append(f"✅ {field_descriptions[field]['label']}: {value}")
    
    result = {
        "success": False,
        "message": "I need some additional information to create your event",
        "action_required": "user_input",
        "missing_fields": missing_fields,
        "questions": questions,
        "provided_fields": provided_fields,
        "instructions": [
            "Please provide the missing information above",
            "You can call create_event_tool again with the complete information",
            "Or provide the missing fields one by one"
        ],
        "example_usage": "Once you have all the required information, call create_event_tool with all fields filled"
    }
    
    return json.dumps(result, ensure_ascii=False, indent=2)


@tool
def create_event_tool(
    event_name: str = "",
    event_type: str = "",
    date_start: str = "",
    location: str = "",
    date_end: Optional[str] = None,
    time_start: Optional[str] = None,
    time_end: Optional[str] = None,
    price: Optional[float] = None,
    directions: Optional[str] = None,
    url: Optional[str] = None,
    description: Optional[str] = None
) -> str:
    """Create a new event when user provides event details
    
    IMPORTANT: Use this tool when users want to CREATE their own event, not when they want to search for existing events.
    Use this when users say "create an event", "I'm going to", "I'm attending", "I have an event", or provide specific event details.
    
    This tool helps users create events by collecting all necessary information
    and validating the data according to the EventModel schema.
    
    Args:
        event_name: Name of the event (required)
        event_type: Type/category of the event (required) - e.g., "cultural", "music", "sports", "food", "art", "family"
        date_start: Start date of the event in YYYY/MM/DD format (required)
        location: Location/venue of the event (required)
        date_end: End date of the event in YYYY/MM/DD format (optional)
        time_start: Start time of the event in HH:MM format (optional)
        time_end: End time of the event in HH:MM format (optional)
        price: Price of the event in HKD (optional, defaults to 0 for free events)
        directions: Directions to the event location (optional)
        url: URL for more information about the event (optional)
        description: Additional description or details about the event (optional)
    
    Returns:
        JSON string containing the created event form with validation results
    """
    logger.info(f"🔧 Executing create_event_tool with event_name: {event_name}")
    
    try:
        # Check for missing required fields
        missing_fields = []
        if not event_name or not event_name.strip():
            missing_fields.append("event_name")
        if not event_type or not event_type.strip():
            missing_fields.append("event_type")
        if not date_start or not date_start.strip():
            missing_fields.append("date_start")
        if not location or not location.strip():
            missing_fields.append("location")
        
        # If required fields are missing, ask the user for them
        if missing_fields:
            return _ask_for_missing_fields(missing_fields, {
                "event_name": event_name,
                "event_type": event_type,
                "date_start": date_start,
                "location": location,
                "date_end": date_end,
                "time_start": time_start,
                "time_end": time_end,
                "price": price,
                "directions": directions,
                "url": url,
                "description": description
            })
        
        # Prepare event data
        event_data = {
            "event_name": event_name.strip(),
            "event_type": event_type.strip(),
            "date_start": date_start.strip(),
            "location": location.strip(),
            "price": price if price is not None else 0.0
        }
        
        # Add optional fields if provided
        if date_end:
            event_data["date_end"] = date_end.strip()
        if time_start:
            event_data["time_start"] = time_start.strip()
        if time_end:
            event_data["time_end"] = time_end.strip()
        if url:
            event_data["url"] = url.strip()
        if description:
            event_data["search_text"] = description.strip()
        
        # Auto-generate transportation directions if not provided
        if not directions or not directions.strip():
            logger.info(f"Auto-generating transportation directions for location: {location}")
            # Use web search to get real transportation information
            try:
                from .langchain_web_tools import web_search_tool
                search_query = f"transportation directions to {location.strip()} Hong Kong MTR bus routes"
                directions = web_search_tool(search_query, max_results=3, search_type="places")
                event_data["directions"] = directions
            except Exception as e:
                logger.warning(f"Failed to get transportation info via web search: {e}")
                # Fallback to simple message
                event_data["directions"] = f"Please check transportation options to {location.strip()}"
        else:
            event_data["directions"] = directions.strip()
        
        # Validate time logic
        if event_data.get("time_start") and event_data.get("time_end"):
            start_time = event_data["time_start"]
            end_time = event_data["time_end"]
            
            # Parse times to minutes for comparison
            try:
                start_hour, start_min = map(int, start_time.split(':'))
                end_hour, end_min = map(int, end_time.split(':'))
                start_minutes = start_hour * 60 + start_min
                end_minutes = end_hour * 60 + end_min
                
                # If start time is same or later than end time, fix it
                if start_minutes >= end_minutes:
                    # Add 1 hour to end time
                    end_hour = start_hour + 1
                    if end_hour >= 24:
                        end_hour = 23
                        end_min = 59
                    event_data["time_end"] = f"{end_hour:02d}:{end_min:02d}"
                    logger.info(f"⚠️ Fixed end time to be after start time: {event_data['time_end']}")
            except ValueError:
                logger.warning(f"Invalid time format: start={start_time}, end={end_time}")
        
        # Create EventModel instance with validation
        try:
            event_model = EventModel(**event_data)
            logger.info(f"✅ Event model created successfully: {event_model.event_name}")
            
            # Generate event form for display
            event_form = _generate_event_form(event_model, description)
            
            # Prepare response - return clean formatted message instead of raw JSON
            formatted_message = f"""已成功為您建立活動！

🎯 **活動詳情**  
🎉 名稱：{event_model.event_name}  
🏷️ 類型：{event_model.event_type.title()}  
📅 日期：{event_model.date_start}  
🕐 時間：{event_model.time_start or '全天'}  
📍 地點：{event_model.location}  
💰 費用：{'免費' if event_model.price == 0 else f'HKD {event_model.price:.2f}'}  
📄 說明：{description or '無'}

✅ 活動已成功創建！  
💡 建議您可以將此活動加入您的行程表，或與朋友分享。

需要我幫您查詢{event_model.location}附近的交通方式、天氣狀況，或是周邊可順道遊覽的景點嗎？"""

            # Also include structured data for the frontend parser
            result = {
                "success": True,
                "message": formatted_message,
                "event_id": event_model.event_id or f"event_{event_model.event_name.lower().replace(' ', '_')}",
                "event_form": event_form,
                "event_data": _serialize_event_data(event_model.to_dict()),
                "validation_passed": True,
                "recommendations": _get_event_recommendations(event_model),
                "ui_action": "show_event_cards"
            }
            
            logger.info(f"✅ create_event_tool completed successfully for event: {event_name}")
            return json.dumps(result, ensure_ascii=False, indent=2)
            
        except Exception as validation_error:
            logger.error(f"❌ Event validation failed: {str(validation_error)}")
            
            # Return validation error with helpful suggestions
            result = {
                "success": False,
                "message": "Event creation failed due to validation errors",
                "error": str(validation_error),
                "validation_passed": False,
                "event_data": _serialize_event_data(event_data),
                "suggestions": _get_validation_suggestions(str(validation_error)),
                "event_form": _generate_error_form(event_data, str(validation_error))
            }
            
            return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in create_event_tool: {str(e)}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error creating event. Please check your input and try again.",
            "validation_passed": False,
            "suggestions": [
                "Ensure all required fields are provided",
                "Check date format (YYYY/MM/DD)",
                "Check time format (HH:MM) if provided",
                "Verify URL format if provided"
            ]
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)


def _generate_event_form(event_model: EventModel, description: Optional[str] = None) -> Dict[str, Any]:
    """Generate a formatted event form for display"""
    
    form = {
        "title": event_model.event_name,  # Just use the event name as title
        "event_details": {
            "📝 Event Name": event_model.event_name,
            "🏷️ Event Type": event_model.event_type.title(),
            "📅 Start Date": event_model.date_start,
            "📍 Location": event_model.location,
            "💰 Price": f"HKD {event_model.price:.2f}" if event_model.price > 0 else "Free",
        },
        "optional_details": {},
        "formatted_display": _format_event_display(event_model),
        "created_at": event_model.created_at.isoformat() if event_model.created_at else None
    }
    
    # Add optional details if present
    if event_model.date_end:
        form["optional_details"]["📅 End Date"] = event_model.date_end
    if event_model.time_start:
        form["optional_details"]["🕐 Start Time"] = event_model.time_start
    if event_model.time_end:
        form["optional_details"]["🕕 End Time"] = event_model.time_end
    if event_model.directions:
        form["optional_details"]["🧭 Directions"] = event_model.directions
    if event_model.url:
        form["optional_details"]["🔗 More Info"] = event_model.url
    if description:
        form["optional_details"]["📄 Description"] = description
    
    return form


def _format_event_display(event_model: EventModel) -> str:
    """Format event for nice display"""
    
    display_lines = [
        f"🎉 **{event_model.event_name}**",
        f"🏷️ Type: {event_model.event_type.title()}",
        f"📅 Date: {event_model.date_start}",
        f"📍 Location: {event_model.location}",
        f"💰 Price: {'HKD ' + str(event_model.price) if event_model.price > 0 else 'Free'}"
    ]
    
    if event_model.date_end:
        display_lines.append(f"📅 End Date: {event_model.date_end}")
    if event_model.time_start:
        display_lines.append(f"🕐 Time: {event_model.time_start}")
    if event_model.time_end:
        display_lines.append(f"🕕 End Time: {event_model.time_end}")
    if event_model.directions:
        display_lines.append(f"🧭 Directions: {event_model.directions}")
    if event_model.url:
        display_lines.append(f"🔗 More Info: {event_model.url}")
    
    return "\n".join(display_lines)


def _get_event_recommendations(event_model: EventModel) -> list:
    """Get recommendations for the created event"""
    
    recommendations = [
        "✅ Event created successfully!",
        "💡 You can now search for similar events using the search tools",
        "🗺️ Consider adding this event to your itinerary",
        "📱 Share this event with friends and family"
    ]
    
    # Add specific recommendations based on event type
    if event_model.event_type.lower() in ["cultural", "art", "music"]:
        recommendations.append("🎨 Check for related cultural events in the same area")
    elif event_model.event_type.lower() in ["sports", "fitness"]:
        recommendations.append("🏃‍♂️ Look for nearby sports facilities and activities")
    elif event_model.event_type.lower() in ["food", "dining"]:
        recommendations.append("🍽️ Explore nearby restaurants and food options")
    elif event_model.event_type.lower() in ["family", "kids"]:
        recommendations.append("👨‍👩‍👧‍👦 Check for family-friendly activities nearby")
    
    return recommendations


def _get_validation_suggestions(error_message: str) -> list:
    """Get helpful suggestions based on validation errors"""
    
    suggestions = []
    
    if "Event name cannot be empty" in error_message:
        suggestions.append("Please provide a valid event name")
    elif "Event type cannot be empty" in error_message:
        suggestions.append("Please specify the event type (e.g., cultural, music, sports, food, art, family)")
    elif "Location cannot be empty" in error_message:
        suggestions.append("Please provide the event location")
    elif "Invalid URL format" in error_message:
        suggestions.append("Please provide a valid URL starting with http:// or https://")
    elif "Price cannot be negative" in error_message:
        suggestions.append("Please provide a non-negative price value")
    elif "End date cannot be before start date" in error_message:
        suggestions.append("Please ensure the end date is not before the start date")
    elif "End time cannot be before start time" in error_message:
        suggestions.append("Please ensure the end time is not before the start time")
    elif "time data" in error_message:
        suggestions.append("Please check the date/time format. Use YYYY/MM/DD for dates and HH:MM for times")
    else:
        suggestions.append("Please check all required fields and formats")
        suggestions.append("Required: event_name, event_type, date_start, location")
        suggestions.append("Optional: date_end, time_start, time_end, price, directions, url")
    
    return suggestions


def _generate_error_form(event_data: dict, error_message: str) -> Dict[str, Any]:
    """Generate an error form showing what was attempted"""
    
    return {
        "title": "❌ Event Creation Failed",
        "error_message": error_message,
        "attempted_data": event_data,
        "required_fields": ["event_name", "event_type", "date_start", "location"],
        "optional_fields": ["date_end", "time_start", "time_end", "price", "directions", "url"],
        "format_requirements": {
            "date_start": "YYYY/MM/DD (e.g., 2024/12/25)",
            "date_end": "YYYY/MM/DD (e.g., 2024/12/26)",
            "time_start": "HH:MM (e.g., 14:30)",
            "time_end": "HH:MM (e.g., 18:00)",
            "price": "Number (e.g., 100.0 for HKD 100)",
            "url": "Full URL (e.g., https://example.com)"
        }
    }


@tool
def get_event_creation_form_tool() -> str:
    """Get a template form for creating events
    
    This tool provides a template form that users can use to understand
    what information is needed to create an event.
    
    Returns:
        JSON string containing the event creation form template
    """
    logger.info("🔧 Executing get_event_creation_form_tool")
    
    try:
        form_template = {
            "title": "📝 Event Creation Form Template",
            "description": "Use this template to create your event. Fill in the required fields and any optional fields you have information for.",
            "form_fields": {
                "required_fields": {
                    "event_name": {
                        "label": "Event Name",
                        "type": "text",
                        "description": "The name of your event",
                        "example": "Hong Kong Art Festival 2024",
                        "required": True
                    },
                    "event_type": {
                        "label": "Event Type",
                        "type": "select",
                        "description": "Category of the event",
                        "options": ["cultural", "music", "sports", "food", "art", "family", "business", "educational", "entertainment"],
                        "example": "cultural",
                        "required": True
                    },
                    "date_start": {
                        "label": "Start Date",
                        "type": "date",
                        "description": "When the event starts",
                        "format": "YYYY/MM/DD",
                        "example": "2024/12/25",
                        "required": True
                    },
                    "location": {
                        "label": "Location",
                        "type": "text",
                        "description": "Where the event takes place",
                        "example": "Hong Kong Cultural Centre, Tsim Sha Tsui",
                        "required": True
                    }
                },
                "optional_fields": {
                    "date_end": {
                        "label": "End Date",
                        "type": "date",
                        "description": "When the event ends (if multi-day)",
                        "format": "YYYY/MM/DD",
                        "example": "2024/12/26"
                    },
                    "time_start": {
                        "label": "Start Time",
                        "type": "time",
                        "description": "What time the event starts",
                        "format": "HH:MM",
                        "example": "14:30"
                    },
                    "time_end": {
                        "label": "End Time",
                        "type": "time",
                        "description": "What time the event ends",
                        "format": "HH:MM",
                        "example": "18:00"
                    },
                    "price": {
                        "label": "Price (HKD)",
                        "type": "number",
                        "description": "Cost of the event (0 for free events)",
                        "example": "100.0"
                    },
                    "directions": {
                        "label": "Directions",
                        "type": "textarea",
                        "description": "How to get to the event location",
                        "example": "Take MTR to Tsim Sha Tsui Station, Exit E"
                    },
                    "url": {
                        "label": "Website URL",
                        "type": "url",
                        "description": "Link to more information about the event",
                        "example": "https://example.com/event"
                    },
                    "description": {
                        "label": "Description",
                        "type": "textarea",
                        "description": "Additional details about the event",
                        "example": "A celebration of Hong Kong's rich cultural heritage..."
                    }
                }
            },
            "usage_instructions": [
                "1. Use the create_event_tool with the required fields",
                "2. Add optional fields if you have the information",
                "3. The tool will validate your input and create the event",
                "4. You'll receive a formatted event form as output"
            ],
            "example_usage": {
                "tool_call": "create_event_tool",
                "parameters": {
                    "event_name": "Hong Kong Art Festival 2024",
                    "event_type": "cultural",
                    "date_start": "2024/12/25",
                    "location": "Hong Kong Cultural Centre, Tsim Sha Tsui",
                    "date_end": "2024/12/26",
                    "time_start": "14:30",
                    "time_end": "18:00",
                    "price": 150.0,
                    "directions": "Take MTR to Tsim Sha Tsui Station, Exit E",
                    "url": "https://example.com/art-festival",
                    "description": "A celebration of Hong Kong's rich cultural heritage with local and international artists"
                }
            }
        }
        
        logger.info("✅ Event creation form template generated successfully")
        return json.dumps(form_template, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in get_event_creation_form_tool: {str(e)}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error generating event creation form template"
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)


@tool
def create_event_interactive_tool(partial_event_data: str = "") -> str:
    """Interactive event creation tool that guides users step by step
    
    This tool helps users create events by asking for information step by step
    and guiding them through the process.
    
    Args:
        partial_event_data: JSON string containing any event data already provided
    
    Returns:
        JSON string with next step instructions or completed event form
    """
    logger.info("🔧 Executing create_event_interactive_tool")
    
    try:
        # Parse any existing data
        existing_data = {}
        if partial_event_data:
            try:
                existing_data = json.loads(partial_event_data)
            except json.JSONDecodeError:
                logger.warning("Invalid JSON in partial_event_data, starting fresh")
        
        # Define the creation steps
        steps = [
            {
                "step": 1,
                "field": "event_name",
                "label": "Event Name",
                "description": "What would you like to call your event?",
                "example": "Hong Kong Art Festival 2024",
                "required": True
            },
            {
                "step": 2,
                "field": "event_type",
                "label": "Event Type",
                "description": "What type of event is this?",
                "example": "cultural",
                "options": ["cultural", "music", "sports", "food", "art", "family", "business", "educational", "entertainment"],
                "required": True
            },
            {
                "step": 3,
                "field": "date_start",
                "label": "Start Date",
                "description": "When does your event start?",
                "example": "2024/12/25",
                "format": "YYYY/MM/DD",
                "required": True
            },
            {
                "step": 4,
                "field": "location",
                "label": "Location",
                "description": "Where will your event take place?",
                "example": "Hong Kong Cultural Centre, Tsim Sha Tsui",
                "required": True
            },
            {
                "step": 5,
                "field": "date_end",
                "label": "End Date (Optional)",
                "description": "When does your event end? (Leave empty if single day)",
                "example": "2024/12/26",
                "format": "YYYY/MM/DD",
                "required": False
            },
            {
                "step": 6,
                "field": "time_start",
                "label": "Start Time (Optional)",
                "description": "What time does your event start?",
                "example": "14:30",
                "format": "HH:MM",
                "required": False
            },
            {
                "step": 7,
                "field": "time_end",
                "label": "End Time (Optional)",
                "description": "What time does your event end?",
                "example": "18:00",
                "format": "HH:MM",
                "required": False
            },
            {
                "step": 8,
                "field": "price",
                "label": "Price (Optional)",
                "description": "How much does your event cost? (0 for free events)",
                "example": "150.0",
                "format": "Number in HKD",
                "required": False
            },
            {
                "step": 9,
                "field": "directions",
                "label": "Directions (Optional)",
                "description": "How can people get to your event?",
                "example": "Take MTR to Tsim Sha Tsui Station, Exit E",
                "required": False
            },
            {
                "step": 10,
                "field": "url",
                "label": "Website URL (Optional)",
                "description": "Do you have a website with more information?",
                "example": "https://example.com/event",
                "format": "Full URL starting with http:// or https://",
                "required": False
            },
            {
                "step": 11,
                "field": "description",
                "label": "Description (Optional)",
                "description": "Any additional details about your event?",
                "example": "A celebration of Hong Kong's rich cultural heritage",
                "required": False
            }
        ]
        
        # Find the next step
        next_step = None
        completed_steps = []
        
        for step in steps:
            field = step["field"]
            if field in existing_data and existing_data[field] and str(existing_data[field]).strip():
                completed_steps.append(step)
            else:
                if not next_step:
                    next_step = step
                break
        
        # If all required fields are complete, try to create the event
        required_fields = [step for step in steps if step["required"]]
        if len(completed_steps) >= len(required_fields):
            # All required fields are provided, create the event
            try:
                # Use the regular create_event_tool with the collected data
                result = create_event_tool.invoke(existing_data)
                result_data = json.loads(result)
                
                if result_data.get("success"):
                    # Add interactive completion message
                    result_data["interactive_completion"] = {
                        "message": "🎉 Congratulations! Your event has been created successfully through the interactive process!",
                        "steps_completed": len(completed_steps),
                        "total_steps": len(steps)
                    }
                
                return json.dumps(result_data, ensure_ascii=False, indent=2)
                
            except Exception as e:
                logger.error(f"Error creating event from interactive data: {e}")
                return json.dumps({
                    "success": False,
                    "error": str(e),
                    "message": "Error creating event from collected data"
                }, ensure_ascii=False, indent=2)
        
        # Show progress and ask for next field
        progress_percentage = (len(completed_steps) / len(steps)) * 100
        
        result = {
            "success": False,
            "message": f"Let's create your event step by step! (Progress: {progress_percentage:.0f}%)",
            "action_required": "user_input",
            "current_step": next_step,
            "progress": {
                "completed": len(completed_steps),
                "total": len(steps),
                "percentage": progress_percentage
            },
            "completed_fields": [step["field"] for step in completed_steps],
            "next_question": {
                "step": next_step["step"],
                "field": next_step["field"],
                "label": next_step["label"],
                "description": next_step["description"],
                "example": next_step["example"],
                "format": next_step.get("format", "Text"),
                "options": next_step.get("options"),
                "required": next_step["required"]
            },
            "instructions": [
                f"Please provide the {next_step['label'].lower()}",
                f"Example: {next_step['example']}",
                f"Format: {next_step.get('format', 'Text')}",
                "You can provide this information and call create_event_interactive_tool again"
            ],
            "example_usage": f"Provide the {next_step['label'].lower()} and call create_event_interactive_tool again with updated data"
        }
        
        logger.info(f"✅ Interactive event creation - Step {next_step['step']}: {next_step['field']}")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in create_event_interactive_tool: {str(e)}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error in interactive event creation process"
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)
