from typing import Dict, Any
from ..states.conversation_state import ConversationState
import logging

logger = logging.getLogger(__name__)


class ResponseGenerationNode:
    """Node for generating final response"""
    
    def __init__(self, llm):
        self.llm = llm
    
    def process(self, state: ConversationState) -> ConversationState:
        """Generate final response with enhanced event data processing"""
        logger.info(f"📝 Starting response generation node for session {state.session_id}")
        try:
            from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
            from app.utils.event_data_parser import EventDataParser
            
            # Process and enhance event data from tool results
            enhanced_messages = self._enhance_messages_with_event_data(state.messages)
            
            # Use the pre-configured LLM without tools for final response
            logger.info(f"Generating final response with {len(enhanced_messages)} messages")
            response = self.llm.invoke(enhanced_messages)
            logger.info(f"Final response generated: {len(response.content) if hasattr(response, 'content') else 'N/A'} characters")
            
            # Update state with final response and add the AI message to the conversation
            return state.update(
                messages=[response],  # Add the AI response message to the conversation
                final_response=response.content if hasattr(response, 'content') else str(response),
                is_complete=True,
                error=None
            )
        except Exception as e:
            logger.error(f"❌ Response generation failed for session {state.session_id}: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
    
    def _enhance_messages_with_event_data(self, messages):
        """Enhance messages with better formatted event data"""
        enhanced_messages = []
        
        for msg in messages:
            if hasattr(msg, 'content'):
                # Skip ToolMessage objects that don't have corresponding tool_calls
                if hasattr(msg, 'tool_call_id'):
                    # Check if there's a preceding message with tool_calls
                    has_preceding_tool_calls = False
                    for prev_msg in messages:
                        if hasattr(prev_msg, 'tool_calls') and prev_msg.tool_calls:
                            has_preceding_tool_calls = True
                            break
                    if not has_preceding_tool_calls:
                        logger.warning(f"Skipping orphaned ToolMessage: {msg.tool_call_id}")
                        continue
                
                # Enhance tool messages with better event formatting
                if hasattr(msg, 'tool_call_id') and 'event' in msg.tool_call_id.lower():
                    enhanced_content = self._format_event_tool_response(msg.content)
                    # Create a new message with enhanced content
                    from langchain_core.messages import ToolMessage
                    enhanced_msg = ToolMessage(
                        content=enhanced_content,
                        tool_call_id=msg.tool_call_id,
                        name=msg.name if hasattr(msg, 'name') else None
                    )
                    enhanced_messages.append(enhanced_msg)
                else:
                    enhanced_messages.append(msg)
            else:
                enhanced_messages.append(msg)
        
        return enhanced_messages
    
    def _format_event_tool_response(self, tool_content: str) -> str:
        """Format event tool response for better AI processing"""
        try:
            import json
            data = json.loads(tool_content)
            
            if not data.get("success", False):
                return tool_content
            
            events = data.get("events", [])
            if not events:
                return tool_content
            
            # Use the event data parser to clean and format events
            from app.utils.event_data_parser import EventDataParser
            cleaned_events = []
            
            for event in events:
                cleaned_event = EventDataParser.clean_event_data(event)
                if cleaned_event.get("event_name") and cleaned_event["event_name"] != "Unknown Event":
                    cleaned_events.append(cleaned_event)
            
            if not cleaned_events:
                return tool_content
            
            # Group events by type
            grouped_events = EventDataParser.group_events_by_type(cleaned_events)
            
            # Create enhanced response
            enhanced_data = data.copy()
            enhanced_data["events"] = cleaned_events
            enhanced_data["event_summary"] = {
                "total_events": len(cleaned_events),
                "events_by_type": {k: len(v) for k, v in grouped_events.items()},
                "formatted_display": EventDataParser.format_events_for_display(cleaned_events, max_events=5)
            }
            
            return json.dumps(enhanced_data, ensure_ascii=False, indent=2)
            
        except Exception as e:
            logger.error(f"Error enhancing event tool response: {e}")
            return tool_content
