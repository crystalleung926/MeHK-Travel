"""
AI Router Text Processing Node
Specialized text processing for location-based assistance
"""

from typing import Dict, Any
from ..states.conversation_state import ConversationState
from langchain_core.messages import SystemMessage
import logging
from datetime import datetime
from .ai_router_system_message import AIRouterSystemMessage

logger = logging.getLogger(__name__)

class AIRouterTextProcessingNode:
    """Node for processing text input for AI Router workflow"""
    
    def __init__(self):
        logger.info("AI Router Text Processing Node initialized")
    
    def process(self, state: ConversationState) -> ConversationState:
        """Process text input and add AI Router system message"""
        logger.info(f"🗺️ AI Router: Starting text processing for session {state.session_id}")
        
        try:
            from datetime import datetime
            
            messages_to_add = []
            
            # Add AI Router system message if not already present
            if not state.messages or not isinstance(state.messages[0], SystemMessage):
                # Get current date and time
                now = datetime.now()
                current_date = now.strftime("%Y年%m月%d日")
                current_time = now.strftime("%H:%M")
                
                # Get AI Router system message
                router_system_message = AIRouterSystemMessage.get_system_message(current_date, current_time)
                
                system_msg = SystemMessage(content=router_system_message)
                messages_to_add.append(system_msg)
                logger.info(f"🗺️ AI Router: Added system message for session {state.session_id}")
            
            # Add user message if we have user input
            if state.user_input:
                from langchain_core.messages import HumanMessage
                user_msg = HumanMessage(content=state.user_input)
                messages_to_add.append(user_msg)
                logger.info(f"🗺️ AI Router: Added user message for session {state.session_id}")
            
            # Use the add_messages reducer to add messages
            if messages_to_add:
                return state.update(messages=messages_to_add)
            
            logger.info(f"🗺️ AI Router: Text processing completed for session {state.session_id}")
            return state
            
        except Exception as e:
            logger.error(f"🗺️ AI Router: Text processing failed for session {state.session_id}: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )

