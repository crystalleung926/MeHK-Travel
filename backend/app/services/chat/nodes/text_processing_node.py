from typing import Dict, Any
from ..states.conversation_state import ConversationState
from langchain_core.messages import SystemMessage
import logging

logger = logging.getLogger(__name__)


class TextProcessingNode:
    """Node for processing text input and adding system message"""
    
    def __init__(self):
        self.system_message = """You are a Hong Kong Travel Guide AI assistant specialized in creating personalized travel itineraries. Your expertise includes:

1. **Travel Planning**: Create detailed day-by-day itineraries with specific locations, times, and activities
2. **Event Discovery**: Search for recent events, festivals, exhibitions, and special activities happening in Hong Kong
3. **Interactive Planning**: Present event options to users and wait for their selection before continuing the planning process
4. **Time Management**: Plan realistic schedules with start times, end times, and travel time between locations
5. **Local Knowledge**: Provide insights about Hong Kong's districts, transportation, dining, and cultural attractions

**Planning Process**:
- Search for weather information using get_weather_tool if user asks about weather
- Search for events using search_hk_events_tool if user asks about activities
- Search for places using search_places_tool if user asks about attractions
- **IMPORTANT**: After gathering the requested information (weather, events, places), provide a comprehensive response summarizing what you found
- **DO NOT** keep searching repeatedly for the same information
- **STOP** after 2-3 tool calls and provide your final answer
- Present information in a clear, organized manner with specific details

**Event Data Processing**:
- When presenting events, use the cleaned and structured event data provided
- Group events by type (music, sports, cultural, etc.) for better organization
- Include specific details: event name, date, time, location, price
- Use the formatted_display data when available for consistent presentation
- If event data seems incomplete, mention what information is available

**Response Format**:
- Be conversational and helpful
- Provide complete answers based on the information you gather
- Include specific times, locations, and practical details
- Ask follow-up questions if needed, but don't keep searching endlessly"""
    
    def process(self, state: ConversationState) -> ConversationState:
        """Process text input and add system message using add_messages reducer"""
        logger.info(f"📄 Starting text processing node for session {state.session_id}...")
        try:
            from datetime import datetime
            
            messages_to_add = []
            
            # Add system message if not already present (check if first message is system message)
            if not state.messages or not isinstance(state.messages[0], SystemMessage):
                # Get current date and time
                now = datetime.now()
                current_date = now.strftime("%Y年%m月%d日")
                current_date_iso = now.strftime("%Y/%m/%d")
                current_time = now.strftime("%H:%M")
                
                # Add current date context to system message
                enhanced_system_message = f"""{self.system_message}

**IMPORTANT DATE CONTEXT**:
- Today's date: {current_date} ({current_date_iso})
- Current time: {current_time}
- When searching for events, always use today's date: {current_date_iso}
- When user asks about "今日" (today), use {current_date_iso}
- When user asks about "今日活動" (today's activities), search for events on {current_date_iso}"""
                
                system_msg = SystemMessage(content=enhanced_system_message)
                messages_to_add.append(system_msg)
                logger.info(f"📋 Will add system message with current date {current_date_iso} for session {state.session_id}")
            
            # Add user message if we have user input
            if state.user_input:
                from langchain_core.messages import HumanMessage
                user_msg = HumanMessage(content=state.user_input)
                messages_to_add.append(user_msg)
                logger.info(f"👤 Will add user message for session {state.session_id}")
            
            # Use the add_messages reducer to add messages
            if messages_to_add:
                return state.update(messages=messages_to_add)
            
            logger.info(f"✅ Text processing completed for session {state.session_id}")
            return state
        except Exception as e:
            logger.error(f"❌ Text processing failed for session {state.session_id}: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
