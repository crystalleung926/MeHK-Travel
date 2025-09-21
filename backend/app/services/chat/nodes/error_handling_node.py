from typing import Dict, Any
from ..states.conversation_state import ConversationState


class ErrorHandlingNode:
    """Node for handling errors and determining next action"""
    
    def process(self, state: ConversationState) -> ConversationState:
        """Handle errors and determine next action"""
        return state
