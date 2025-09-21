from typing import Dict, Any
from ..states.conversation_state import ConversationState

import logging

logger = logging.getLogger(__name__)


class VoiceInputNode:
    """Node for processing voice input and converting to text using Google Speech-to-Text"""
    
    def __init__(self):
       pass
    
    def process(self, state: ConversationState) -> ConversationState:

        return
        # """Process voice input and convert to text"""
        # logger.info(f"🎤 Starting voice input node for session {state.session_id}")
        # try:
        #     # This would integrate with your voice-to-text service
        #     result = self.llm_controller.process_voice_input(state)
        #     logger.info(f"✅ Voice input processing completed for session {state.session_id}")
        #     return state.update(
        #         processed_text=result.get("processed_text"),
        #         metadata=result.get("metadata", {}),
        #         error=result.get("error")
        #     )
        # except Exception as e:
        #     logger.error(f"❌ Voice input processing failed for session {state.session_id}: {e}")
        #     return state.update(
        #         error_count=state.error_count + 1,
        #         error=str(e)
        #     )
