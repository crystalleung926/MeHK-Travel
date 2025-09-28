from typing import Dict, Any
from ..states.conversation_state import ConversationState
from langchain_core.messages import SystemMessage
from ...ai_router_system_message import AIRouterSystemMessage
import logging

logger = logging.getLogger(__name__)


class TextProcessingNode:
    """Node for processing text input and adding system message"""
    
    def __init__(self):
        self.ai_planner_system_message = """You are a Hong Kong Travel Guide AI assistant. Help users with:

**EVENTS**:
- Create personal events: Use create_event_tool when users say "I'm going to", "I'm attending", "I have an event", "create an event", or provide their own event details (include directions parameter for transportation info)
- Search public events: Use search_hk_events_tool ONLY when users ask "what events are happening", "what can I do", "what activities are available", "show me events" (limit to 3 results max)
- User events: Use get_user_events_list_tool when users ask about their schedule

**PLACES & NAVIGATION**:
- Find places: Use search_places_around_location_tool for restaurants, attractions, shopping (limit to 3 results max)
- Show location: Use search_places_around_location_tool when users ask "where is X?" to trigger map location
- Get directions: Use ask_starting_location_tool when users ask "how can I get there?" to ask about starting location. The tool will return structured data with message_type and destination - YOU must generate the appropriate message based on the message_type ("ask_starting_location" or "confirm_current_location") and destination
- Route recommendations: When users provide GPS coordinates, use handle_location_with_coordinates_tool first, then generate_route_recommendations_tool to create structured route recommendations
- Route calculation: After getting starting location, use control_map_tool for actual navigation


**WEATHER**:
- Use get_weather_tool only when users specifically ask about weather

**RULES**:
- Keep responses conversational and helpful
- Don't include tool status messages in final responses
- Stop after 1-2 tool calls maximum
- Answer simple questions directly without tools
- **DO NOT hardcode route information** - Use handle_location_with_coordinates_tool first, then generate_route_recommendations_tool to generate structured route recommendations
- When users provide GPS coordinates, use handle_location_with_coordinates_tool first, then generate_route_recommendations_tool to create structured recommendations
- **GENERATE MESSAGES**: When tools return structured data (like ask_starting_location_tool), YOU must generate the actual conversational message to the user based on the message_type and context. For example:
  - message_type: "ask_starting_location" → Generate a message asking where to start from
  - message_type: "confirm_current_location" → Generate a message asking to confirm using current location"""
    
    def _get_system_message(self, workflow_type: str, current_date: str, current_time: str) -> str:
        """Get the appropriate system message based on workflow type"""
        if workflow_type == "router":
            return AIRouterSystemMessage.get_system_message(current_date, current_time)
        else:
            # Default AI Planner system message
            return f"""{self.ai_planner_system_message}

**LANGUAGE INSTRUCTION**:
- DEFAULT: Always respond in englist unless the user explicitly writes in different language
- If the user writes in Traditional Chinese, respond in Traditional Chinese (繁體中文)
- If the user writes in Simplified Chinese, respond in Simplified Chinese (简体中文)
- Use user language for all event descriptions, place information, weather data, and general responses

**IMPORTANT DATE CONTEXT**:
- Today's date: {current_date} ({current_date.replace('年', '/').replace('月', '/').replace('日', '')})
- Current time: {current_time}
- When searching for events, always use today's date: {current_date.replace('年', '/').replace('月', '/').replace('日', '')}
- When user asks about today, use {current_date.replace('年', '/').replace('月', '/').replace('日', '')}
- When user asks about today's activities, search for events on {current_date.replace('年', '/').replace('月', '/').replace('日', '')}"""
    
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
                
                # Get the appropriate system message based on workflow type
                workflow_type = state.workflow_type or "planner"  # Default to planner if not set
                enhanced_system_message = self._get_system_message(workflow_type, current_date, current_time)
                
                system_msg = SystemMessage(content=enhanced_system_message)
                messages_to_add.append(system_msg)
                logger.info(f"📋 Will add {workflow_type} system message with current date {current_date_iso} for session {state.session_id}")
            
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