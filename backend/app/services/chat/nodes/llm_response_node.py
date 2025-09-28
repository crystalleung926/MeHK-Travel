from typing import Dict, Any, AsyncGenerator
from ..states.conversation_state import ConversationState
import logging
import asyncio

logger = logging.getLogger(__name__)


class LLMResponseNode:
    """Node for generating LLM response and determining if tools are needed"""
    
    def __init__(self, llm_with_tools):
        if not llm_with_tools:
            raise ValueError("llm_with_tools cannot be None")
        self.llm_with_tools = llm_with_tools
        logger.info("LLMResponseNode initialized successfully")
    
    def process(self, state: ConversationState) -> ConversationState:
        """Generate LLM response and determine if tools are needed (synchronous)"""
        logger.info(f"🧠 Starting LLM reasoning node for session {state.session_id}")
        try:
            from langchain_core.messages import HumanMessage
            
            # Prepare messages for the LLM - use existing messages from state
            messages = []
            for msg in state.messages:
                if hasattr(msg, 'content'):
                    messages.append(msg)
            
            # Use the pre-configured LLM with tools
            # The streaming will be handled by LangGraph's message streaming
            ai_message = self.llm_with_tools.invoke(messages)
            
            # Extract tool calls for state update
            tool_calls = ai_message.tool_calls if hasattr(ai_message, 'tool_calls') and ai_message.tool_calls else []
            
            # If no tool calls, this is the final response
            final_response = None
            if not tool_calls and hasattr(ai_message, 'content'):
                final_response = ai_message.content
                logger.info(f"Final response generated: {len(final_response)} characters")
                logger.info(f"Final response content: {final_response[:200]}...")
            else:
                logger.info(f"Tool calls present: {len(tool_calls) if tool_calls else 0}, not setting final response")
            
            # Update state - the add_messages reducer will automatically add the AIMessage
            return state.update(
                messages=[ai_message],  # The reducer will merge this with existing messages
                tool_calls=tool_calls,
                final_response=final_response,
                is_complete=not bool(tool_calls),  # Complete if no tool calls
                error=None
            )
        except Exception as e:
            logger.error(f"❌ LLM reasoning failed for session {state.session_id}: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
    
    