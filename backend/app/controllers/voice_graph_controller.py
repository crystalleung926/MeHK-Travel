from ..services.chat.chat_state_manager import ChatStateManager

from ..models.response import FlaskResponse, APIResponse
from ..models.state_data import StateData
from ..utils.state_data_parser import StateDataParser
from ..services.llm_service import LLMService
from ..services.tool_registry_service import ToolRegistryService
from langgraph.checkpoint.memory import InMemorySaver
import logging
import asyncio
from typing import Dict, Any

logger = logging.getLogger(__name__)


class VoiceGraphController:
    """Handles LangGraph workflow for voice and text processing"""
    
    def __init__(self):
        # Create LLM and tools outside the graph (following LangGraph tutorial pattern)
        self.llm_service = LLMService()
        self.tool_registry = ToolRegistryService()
        
        # Get LLM instance with streaming enabled and bind tools
        self.llm = self.llm_service.get_llm("qwen/qwen-plus-2025-07-28", streaming=True)
        tools = self.tool_registry.get_all_tools()
        if tools:
            self.llm_with_tools = self.llm.bind_tools(tools)
            logger.info(f"Bound {len(tools)} tools to LLM")
        else:
            self.llm_with_tools = self.llm
            logger.info("No tools available, using LLM without tools")
        
        # Create chat manager with LLM
        self.chat_manager = ChatStateManager(self.llm, self.llm_with_tools)
        
        # Create memory checkpointer in the controller
        self.memory = InMemorySaver()
        # Compile the graph with memory checkpointer
        self.graph = self.chat_manager.graph.compile(checkpointer=self.memory)
    
    def process_text_input_stream(self, text: str, session_id: str = None, user_id: str = "public"):
        """Process text input with LangGraph streaming workflow"""
        try:
            # Generate new session ID if not provided to ensure clean state
            if not session_id:
                import uuid
                session_id = str(uuid.uuid4())
                logger.info(f"Generated new session ID: {session_id}")
            
            
            
            # Create initial state - message management will handle adding system message
            from ..services.chat.states.conversation_state import ConversationState
            
            initial_state = ConversationState(
                messages=[],  # Empty messages - message management node will add system + human messages
                user_id=user_id,
                session_id=session_id,
               
                user_input=text,
                is_stream=True  # Enable streaming for text input
            )
            
            # Use LangGraph streaming instead of direct LLM calls
            logger.info(f"Starting LangGraph streaming for session {session_id}")
            _thread_id = f"{user_id}_{session_id}"
            final_state_data = None
            complete_response_sent = False
            
            # Use both "messages" for tokens and "updates" for completion detection
            # Add recursion limit to prevent infinite loops
            for stream_mode, chunk in self.graph.stream(
                initial_state, 
                config={
                    "configurable": {"thread_id": _thread_id},
                    "recursion_limit": 100  # Increased limit for complex multi-tool workflows
                },
                stream_mode=["messages", "updates"]
            ):
                # Handle LLM token streaming
                if stream_mode == "messages":
                    token, metadata = chunk
                    
                    # Only process tokens from the llm_response node
                    if metadata.get("langgraph_node") == "llm_response":
                        if token.content:
                            yield {
                                "type": "text",
                                "content": token.content,
                                "is_complete": False,
                                "metadata": {"conversation_id": _thread_id},
                            }
                    
                    # Handle tool call messages separately
                    elif metadata.get("langgraph_node") == "tool_call":
                        if hasattr(token, 'content') and token.content:
                            # Send tool status as separate status update
                            yield {
                                "type": "status_update",
                                "data": {
                                    "status": f"🔧 {token.content}",
                                    "conversation_id": _thread_id
                                }
                            }          
                
                # Handle completion detection and final state
                elif stream_mode == "updates":
                    # Log all update chunks to debug
                    logger.info(f"Update chunk received: {chunk}")
                    
                    # Capture final state when workflow completes
                    if isinstance(chunk, dict):
                        if "end" in chunk:
                            final_state_data = chunk["end"]
                            logger.info(f"Workflow completed, final state captured")
                            logger.info(f"Final state data keys: {final_state_data.keys() if isinstance(final_state_data, dict) else 'Not a dict'}")
                            
                            # Get the final response from the state
                            final_response = final_state_data.get("final_response", "")
                            logger.info(f"Final response from state: {final_response[:100] if final_response else 'None'}")
                            
                            # If no final_response, try to get it from the last AI message
                            if not final_response:
                                messages = final_state_data.get("messages", [])
                                logger.info(f"Messages in final state: {len(messages)}")
                                if messages and hasattr(messages[-1], 'content'):
                                    final_response = messages[-1].content
                                    logger.info(f"Final response from last message: {final_response[:100] if final_response else 'None'}")
                            
                            # Yield the complete final response with tool results
                            if final_response:
                                logger.info(f"Yielding complete response: {len(final_response)} characters")
                                complete_response_sent = True
                                
                                # Parse tool results into structured state data
                                tool_results = final_state_data.get("tool_results", [])
                                state_data = StateDataParser.parse_tool_results(
                                    tool_results, _thread_id, session_id, user_id
                                )
                                
                                yield {
                                    "type": "complete",
                                    "response": final_response,
                                    "metadata": {
                                        "conversation_id": _thread_id,
                                        "state_data": state_data.to_dict()
                                    },
                                }
                            else:
                                logger.warning("No final response found in state")
                        
                        # Check if this is the final state from any node
                        elif any(key in chunk for key in ["llm_response", "voice_output", "text_processing", "tool_call"]):
                            # This might be the final state, check if it has final_response
                            for node_name, node_data in chunk.items():
                                if isinstance(node_data, dict) and "final_response" in node_data:
                                    final_response = node_data.get("final_response", "")
                                    if final_response:
                                        logger.info(f"Found final response in {node_name}: {len(final_response)} characters")
                                        complete_response_sent = True
                                        # Parse tool results into structured state data
                                        tool_results = node_data.get("tool_results", [])
                                        state_data = StateDataParser.parse_tool_results(
                                            tool_results, _thread_id, session_id, user_id
                                        )
                                        
                                        yield {
                                            "type": "complete",
                                            "response": final_response,
                                            "metadata": {
                                                "conversation_id": _thread_id,
                                                "state_data": state_data.to_dict()
                                            },
                                        }
                                        break
                        
                        # Handle tool calls from llm_response node
                        if "llm_response" in chunk:
                            llm_response = chunk["llm_response"]
                            
                            if "messages" in llm_response and llm_response["messages"]:
                                last_message = llm_response["messages"][-1]
                                
                                if hasattr(last_message, 'tool_calls') and last_message.tool_calls:
                                    tool_call = last_message.tool_calls[0]
                                    tool_name = tool_call['name']
                                    tool_args = tool_call.get('args', {})
                                    tool_message = self._get_tool_status_message(tool_name)
                                    
                                    yield {
                                        "type": "tool",
                                        "tool_name": tool_name,
                                        "content": tool_message,
                                        "is_complete": False,
                                        "metadata": {"conversation_id": _thread_id},
                                    }
            
            # Fallback: If we haven't sent a complete response yet, try to get it from the final state
            if not complete_response_sent:
                logger.info("Streaming completed, checking for final response in fallback")
                try:
                    # Get the final state from the graph
                    final_state = self.graph.invoke(
                        initial_state,
                        config={"configurable": {"thread_id": _thread_id}}
                    )
                    
                    # Check for human intervention first
                    intervention_response = self._check_for_human_intervention(final_state)
                    if intervention_response:
                        logger.info(f"Fallback: Human intervention required: {intervention_response.get('intervention_type')}")
                        
                        # Parse tool results into structured state data
                        tool_results = final_state.get("tool_results", [])
                        state_data = StateDataParser.parse_tool_results(
                            tool_results, _thread_id, session_id, user_id
                        )
                        
                        yield {
                            **intervention_response,
                            "metadata": {
                                "conversation_id": _thread_id,
                                "session_id": session_id,
                                "user_id": user_id,
                                "state_data": state_data.to_dict()
                            }
                        }
                    else:
                        # Extract final response
                        final_response = final_state.get("final_response", "")
                        if not final_response:
                            messages = final_state.get("messages", [])
                            if messages and hasattr(messages[-1], 'content'):
                                final_response = messages[-1].content
                        
                        if final_response:
                            logger.info(f"Fallback: Yielding complete response: {len(final_response)} characters")
                            
                            # Parse tool results into structured state data
                            tool_results = final_state.get("tool_results", [])
                            state_data = StateDataParser.parse_tool_results(
                                tool_results, _thread_id, session_id, user_id
                            )
                            
                            yield {
                                "type": "complete",
                                "response": final_response,
                                "metadata": {
                                    "conversation_id": _thread_id,
                                    "state_data": state_data.to_dict()
                                },
                            }
                        else:
                            logger.warning("Fallback: No final response found")
                            yield {
                                "type": "complete",
                                "response": "No response generated",
                                "metadata": {"conversation_id": _thread_id},
                            }
                except Exception as fallback_error:
                    logger.error(f"Fallback error: {fallback_error}")
                    yield {
                        "type": "complete",
                        "response": "Error generating response",
                        "metadata": {"conversation_id": _thread_id},
                    }
                    
        except Exception as e:
            logger.error(f"Error in ask_question_with_langgraph_stream: {e}")
            logger.error(f"Error type: {type(e)}")
            logger.error(f"Error location: {e.__traceback__.tb_frame.f_code.co_filename}:{e.__traceback__.tb_lineno}")
            import traceback
            logger.error(f"Full traceback: {traceback.format_exc()}")
            yield {
                "type": "error",
                "message": str(e), "metadata": {"conversation_id": _thread_id},
            }
    

    def _get_tool_status_message(self, tool_name: str) -> str:
        """Get user-friendly status message for tool usage"""
        tool_messages = {
            "search_hk_events_tool": "🔍 Searching for Hong Kong events and activities...",
            "select_event_tool": "📅 Presenting event options for your selection...",
            "search_places_tool": "📍 Searching for places and attractions...",
            "get_weather_tool": "🌤️ Checking weather conditions...",
            "generate_route_map_tool": "🗺️ Creating your personalized route map...",
            "unknown_tool": "🔧 Using tool..."
        }
        return tool_messages.get(tool_name, f"🔧 Using {tool_name}...")
    
    def _check_for_human_intervention(self, state: Dict[str, Any]) -> Dict[str, Any]:
        """Check if human intervention is required in the state"""
        intervention_required = state.get("intervention_required", False)
        intervention_data = state.get("intervention_data", {})
        
        if intervention_required and intervention_data:
            return {
                "type": "human_intervention",
                "intervention_type": intervention_data.get("type", "general"),
                "message": intervention_data.get("message", "I need your input to help plan your trip."),
                "formatted_message": intervention_data.get("formatted_message", ""),
                "options": intervention_data.get("options", []),
                "suggestions": intervention_data.get("suggestions", []),
                "context": intervention_data.get("context", {})
            }
        return None
    
    
    def clear_session_memory(self, session_id: str, user_id: str = "public"):
        """Clear memory for a specific session to ensure clean state"""
        try:
            thread_id = f"{user_id}_{session_id}"
            # Clear the checkpoint for this thread
            if hasattr(self.memory, 'clear'):
                self.memory.clear(thread_id)
                logger.info(f"Cleared memory for session {session_id}")
            else:
                logger.warning("Memory saver does not support clearing individual sessions")
        except Exception as e:
            logger.error(f"Failed to clear memory for session {session_id}: {e}")
    
