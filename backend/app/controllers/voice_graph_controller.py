from ..services.chat.chat_state_manager import ChatStateManager

from ..models.response import FlaskResponse, APIResponse
from ..models.state_data import StateData
from ..utils.state_data_parser import StateDataParser
from ..services.llm_service import LLMService
from ..services.tool_registry_service import ToolRegistryService
from langgraph.checkpoint.memory import InMemorySaver
import asyncio
from typing import Dict, Any

 


class VoiceGraphController:
    """Handles LangGraph workflow for voice and text processing"""
    
    def __init__(self):
        try:
            # Create LLM and tools outside the graph (following LangGraph tutorial pattern)
            self.llm_service = LLMService()
            self.tool_registry = ToolRegistryService()
            
            # Get LLM instance with streaming enabled and bind tools
            self.llm = self.llm_service.get_llm("qwen/qwen3-14b", streaming=True)
            if not self.llm:
                raise Exception("Failed to initialize LLM - check API keys and configuration")
            
            # Don't bind tools here - we'll bind them dynamically based on workflow type
            # Create chat manager with base LLM (tools will be bound per request)
            self.chat_manager = ChatStateManager(self.llm, self.llm)
            
            # Create memory checkpointer in the controller
            self.memory = InMemorySaver()
            # Compile the graph with memory checkpointer
            self.graph = self.chat_manager.graph.compile(checkpointer=self.memory)
            
        except Exception as e:
            raise
    
    def _get_router_tools(self):
        """Get tools specifically useful for AI Router"""
        all_tools = self.tool_registry.get_all_tools()
        
        # Filter for router-relevant tools
        router_tool_names = [
            'search_places_around_location_tool',
            'search_nearby_facilities_tool',  # New Google Places API tool
            'control_map_tool',
            'get_nearby_facilities_tool',
            'get_weather_tool',
            # New starting location tools
            'ask_starting_location_tool',
            'handle_starting_location_choice_tool',
            'geocode_starting_location_tool',
            'handle_direct_location_tool',
            'handle_location_with_coordinates_tool',
            'generate_route_recommendations_tool'
        ]
        
        router_tools = []
        for tool in all_tools:
            if hasattr(tool, 'name') and tool.name in router_tool_names:
                router_tools.append(tool)
        
        return router_tools
    
    def _get_planner_tools(self):
        """Get all tools for AI Planner (default behavior)"""
        return self.tool_registry.get_all_tools()
    
    def _get_llm_with_tools(self, workflow_type: str):
        """Get LLM bound with appropriate tools based on workflow type"""
        if workflow_type == "router":
            tools = self._get_router_tools()
        else:
            tools = self._get_planner_tools()
        
        if tools:
            return self.llm.bind_tools(tools)
        else:
            return self.llm
    
    def process_text_input_stream(self, text: str, session_id: str = None, user_id: str = "public", user_location: Dict[str, float] = None, workflow_type: str = "planner"):
        """Process text input with LangGraph streaming workflow"""
        try:
            # Generate new session ID if not provided to ensure clean state
            if not session_id:
                import uuid
                session_id = str(uuid.uuid4())
            
            # Get LLM with appropriate tools for this workflow type
            llm_with_tools = self._get_llm_with_tools(workflow_type)
            
            # Create a temporary ChatStateManager with the right tools for this request
            temp_chat_manager = ChatStateManager(self.llm, llm_with_tools)
            temp_graph = temp_chat_manager.graph.compile(checkpointer=self.memory)
            
            
            
            # Create initial state with clean conversation to avoid tool call ID conflicts
            from ..services.chat.states.conversation_state import ConversationState
            from langchain_core.messages import HumanMessage
            
            # Inject user location as a system context message if available
            system_messages = []
            if user_location and isinstance(user_location, dict) and 'lat' in user_location and 'lng' in user_location:
                from langchain_core.messages import SystemMessage
                system_messages.append(SystemMessage(content=f"USER_LOCATION: lat={user_location['lat']}, lng={user_location['lng']}"))

            initial_state = ConversationState(
                messages=system_messages + [HumanMessage(content=text)],  # System context then human message
                user_id=user_id,
                session_id=session_id,
                user_input=text,
                is_stream=True,  # Enable streaming for text input
                workflow_type=workflow_type  # Set workflow type for system message selection
            )
            
            # Use LangGraph streaming instead of direct LLM calls
            _thread_id = f"{user_id}_{session_id}"
            final_state_data = None
            streaming_complete = False  # Flag to track if streaming completed successfully
            
            # Use both "messages" for tokens and "updates" for completion detection
            # Add recursion limit to prevent infinite loops
            for stream_mode, chunk in temp_graph.stream(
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
                        # Filter out system messages from streaming
                        from langchain_core.messages import SystemMessage
                        if token.content and not isinstance(token, SystemMessage):
                            yield {
                                "type": "text",
                                "content": token.content,
                                "is_complete": False,
                                "metadata": {"conversation_id": _thread_id},
                            }
                    
                    # Handle tool call messages separately
                    elif metadata.get("langgraph_node") == "tool_call":
                        if hasattr(token, 'content') and token.content:
                            # Parse tool result if it's JSON
                            try:
                                import json
                                tool_data = json.loads(token.content)
                                
                                # Check for human intervention
                                if tool_data.get("intervention_required"):
                                    intervention_data = tool_data.get("intervention_data", {})
                                    yield {
                                        "type": "human_intervention",
                                        "intervention_type": tool_data.get("intervention_type", "general"),
                                        "message": tool_data.get("message", "I need your input to continue."),
                                        "action": tool_data.get("action", ""),
                                        "destination": tool_data.get("destination"),
                                        "context": {
                                            "tool_name": tool_data.get("tool_name", "unknown"),
                                            "original_error": tool_data.get("error")
                                        },
                                        "metadata": {"conversation_id": _thread_id}
                                    }
                                    return  # Stop streaming, wait for human input
                                
                                # Send structured tool data as status update (for frontend processing)
                                yield {
                                    "type": "status_update",
                                    "data": {
                                         "message": tool_data.get("message", "Tool completed successfully"),
                                        "status": {
                                        "tool_name": tool_data.get("tool_name", "unknown"),
                                        "result": tool_data,
                                        "conversation_id": _thread_id}
                                    }
                                }
                            except (json.JSONDecodeError, AttributeError):
                                # If not JSON, send as simple status (without emoji)
                                yield {
                                    "type": "status_update",
                                    "data": {
                                        "status": token.content,
                                        "conversation_id": _thread_id
                                    }
                                }          
                
                # Handle completion detection and final state
                elif stream_mode == "updates":
                    # Handle update chunks
                    
                    # Check for final response from any node
                    if isinstance(chunk, dict):
                        # Check if this is the output node with final response
                        if "output" in chunk:
                            output_data = chunk["output"]
                            final_response = ""  # Initialize final_response
                            
                            if isinstance(output_data, dict) and "final_response" in output_data:
                                final_response = output_data.get("final_response", "")
                                if final_response:
                                    streaming_complete = True  # Mark streaming as complete
                                    
                            # Parse tool results into structured state data
                            tool_results = output_data.get("tool_results", [])
                            state_data = StateDataParser.parse_tool_results(
                                tool_results, _thread_id, session_id, user_id, output_data
                            )
                                    
                            # Also include structured data directly from state (added by tools)
                            from app.services.chat.tool_result_handler import ToolResultHandler
                            ToolResultHandler._add_state_data_to_state_data(state_data, output_data)
                            
                            # Only yield complete response if we have a final_response
                            if final_response:
                                yield {
                                    "type": "complete",
                                    "response": final_response,
                                    "metadata": {
                                        "conversation_id": _thread_id,
                                        "state_data": state_data.to_dict()
                                    },
                                }
                        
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
                                        "message": tool_message,
                                        "is_complete": False,
                                        "metadata": {"conversation_id": _thread_id},
                                    }
                        
                        # Handle tool results from tool_call node
                        if "tool_call" in chunk:
                            tool_call_data = chunk["tool_call"]
                            
                            # Check for human intervention first
                            if tool_call_data.get("intervention_required"):
                                intervention_data = tool_call_data.get("intervention_data", {})
                                yield {
                                    "type": "human_intervention",
                                    "intervention_type": intervention_data.get("type", "general"),
                                    "message": intervention_data.get("message", "I need your input to continue."),
                                    "action": intervention_data.get("action", ""),
                                    "destination": intervention_data.get("destination"),
                                    "context": intervention_data.get("context", {}),
                                    "metadata": {"conversation_id": _thread_id}
                                }
                                return  # Stop streaming, wait for human input
                            
                            # Check if we have tool results
                            if "tool_results" in tool_call_data and tool_call_data["tool_results"]:
                                for tool_result in tool_call_data["tool_results"]:
                                    tool_name = tool_result.get("tool_name", "unknown")
                                    result_data = tool_result.get("result", {})
                                    
                                    # Send structured tool result as status update
                                    yield {
                                        "type": "status_update",
                                        "data": {
                                            "tool_name": tool_name,
                                            "result": result_data,
                                            "conversation_id": _thread_id
                                        }
                                    }
            
            # Fallback: Only run if streaming didn't complete successfully
            if not streaming_complete:
                try:
                    # Get the final state from the graph
                    final_state = self.graph.invoke(
                        initial_state,
                        config={"configurable": {"thread_id": _thread_id}}
                    )
                    
                    # Check for human intervention first
                    intervention_response = self._check_for_human_intervention(final_state)
                    if intervention_response:
                        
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
                            
                            # Parse tool results into structured state data
                            tool_results = final_state.get("tool_results", [])
                            state_data = StateDataParser.parse_tool_results(
                                tool_results, _thread_id, session_id, user_id, final_state
                            )
                            
                            # Also include structured data directly from state (added by tools)
                            from app.services.chat.tool_result_handler import ToolResultHandler
                            ToolResultHandler._add_state_data_to_state_data(state_data, final_state)
                            
                            yield {
                                "type": "complete",
                                "response": final_response,
                                "metadata": {
                                    "conversation_id": _thread_id,
                                    "state_data": state_data.to_dict()
                                },
                            }
                        else:
                            yield {
                                "type": "complete",
                                "response": "No response generated",
                                "metadata": {"conversation_id": _thread_id},
                            }
                except Exception as fallback_error:
                    # Always send error response if fallback fails
                    yield {
                        "type": "complete",
                        "response": "Error generating response",
                        "metadata": {"conversation_id": _thread_id},
                    }
            else:
                pass
                    
        except Exception as e:
            yield {
                "type": "error",
                "message": str(e), "metadata": {"conversation_id": _thread_id},
            }
    

    def _get_tool_status_message(self, tool_name: str) -> str:
        """Get user-friendly status message for tool usage"""
        tool_messages = {
            "search_hk_events_tool": "🔍 Searching for Hong Kong events and activities...",
            "select_event_tool": "📅 Presenting event options for your selection...",
            "search_places_around_location_tool": "📍 Searching for places and attractions...",
            "get_weather_tool": "🌤️ Checking weather conditions...",
            "create_multi_day_trip_plan": "🧭 Creating your multi-day trip plan...",
            "create_itinerary_tool": "🗓️ Building an itinerary...",
            "generate_route_recommendations_tool": "🗺️ Finding route options...",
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
            else:
                pass
        except Exception as e:
            pass
    
