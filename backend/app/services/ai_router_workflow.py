"""
AI Router Workflow
Specialized workflow for location-based assistance and navigation
"""

from typing import Dict, Any, AsyncGenerator
import logging
from ..services.chat.chat_state_manager import ChatStateManager
from ..services.llm_service import LLMService
from ..services.tool_registry_service import ToolRegistryService
from ..models.state_data import StateData
from langgraph.checkpoint.memory import InMemorySaver

logger = logging.getLogger(__name__)

class AIRouterWorkflow:
    """AI Router workflow for location-based assistance"""
    
    def __init__(self):
        try:
            # Initialize services
            logger.info("Initializing AI Router workflow...")
            self.llm_service = LLMService()
            self.tool_registry = ToolRegistryService()
            
            # Get LLM instance with streaming enabled
            logger.info("Getting LLM instance for AI Router...")
            self.llm = self.llm_service.get_llm("qwen/qwen3-14b", streaming=True)
            if not self.llm:
                raise Exception("Failed to initialize LLM for AI Router")
            
            # Get router-specific tools
            logger.info("Getting AI Router tools...")
            router_tools = self._get_router_tools()
            if router_tools:
                logger.info(f"Binding {len(router_tools)} router tools to LLM...")
                self.llm_with_tools = self.llm.bind_tools(router_tools)
                logger.info(f"Successfully bound {len(router_tools)} router tools to LLM")
            else:
                self.llm_with_tools = self.llm
                logger.info("No router tools available, using LLM without tools")
            
            # Create specialized chat manager for routing
            logger.info("Creating AI Router chat state manager...")
            self.chat_manager = ChatStateManager(self.llm, self.llm_with_tools)
            
            # Create memory checkpointer
            logger.info("Creating memory checkpointer for AI Router...")
            self.memory = InMemorySaver()
            
            logger.info("AI Router workflow initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize AI Router workflow: {e}")
            raise
    
    def _get_router_tools(self):
        """Get tools specifically useful for AI Router"""
        all_tools = self.tool_registry.get_all_tools()
        
        # Filter for router-relevant tools
        router_tool_names = [
            'search_places_around_location_tool',
            'control_map_tool',
            'get_nearby_facilities_tool',
            # 'request_location_permission_tool',  # Commented out - using new starting location flow
            # 'handle_location_permission_tool',  # Commented out - using new starting location flow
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
        
        logger.info(f"Selected {len(router_tools)} router-specific tools")
        return router_tools
    
    async def process_router_request(
        self, 
        text: str, 
        user_id: str, 
        session_id: str,
        user_location: Optional[Dict[str, float]] = None
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        Process AI Router request with location-based assistance
        """
        try:
            logger.info(f"AI Router: Processing request from user {user_id}, session {session_id}")
            logger.info(f"AI Router: Request: {text[:100]}...")
            
            # Create initial state with router-specific context
            initial_state = StateData(
                user_id=user_id,
                session_id=session_id,
                user_input=text,
                is_stream=True,
                user_location=user_location,  # Include user location if available
                workflow_type="router"  # Mark as router workflow
            )
            
            # Use LangGraph streaming for router workflow
            thread_id = f"router_{user_id}_{session_id}"
            config = {
                "configurable": {"thread_id": thread_id},
                "recursion_limit": 50  # Lower limit for router requests
            }
            
            logger.info(f"AI Router: Starting LangGraph execution for thread {thread_id}")
            
            # Stream the router workflow
            for stream_mode, chunk in self.chat_manager.graph.stream(
                initial_state,
                config=config,
                stream_mode=["messages", "updates"]
            ):
                # Handle LLM token streaming
                if stream_mode == "messages":
                    token, metadata = chunk
                    
                    # Only process tokens from the llm_response node
                    if metadata.get("langgraph_node") == "llm_response":
                        from langchain_core.messages import SystemMessage
                        if token.content and not isinstance(token, SystemMessage):
                            yield {
                                "type": "text",
                                "content": token.content,
                                "is_complete": False,
                                "metadata": {"conversation_id": thread_id, "workflow": "router"},
                            }
                
                # Handle tool call messages
                elif stream_mode == "updates":
                    if chunk.get('tool_calls'):
                        for tool_call in chunk['tool_calls']:
                            tool_name = tool_call.get('name', 'unknown')
                            logger.info(f"AI Router: Executing tool: {tool_name}")
                            
                            yield {
                                "type": "tool_status",
                                "tool_name": tool_name,
                                "status": "executing",
                                "message": f"Using {tool_name} to help with your request...",
                                "metadata": {"conversation_id": thread_id, "workflow": "router"}
                            }
                    
                    # Handle tool results
                    if chunk.get('tool_results'):
                        for tool_result in chunk['tool_results']:
                            tool_name = tool_result.get('tool_name', 'unknown')
                            logger.info(f"AI Router: Tool {tool_name} completed")
                            
                            yield {
                                "type": "tool_status",
                                "tool_name": tool_name,
                                "status": "completed",
                                "result": tool_result.get('result'),
                                "metadata": {"conversation_id": thread_id, "workflow": "router"}
                            }
                    
                    # Handle final response
                    if chunk.get('final_response'):
                        final_response = chunk['final_response']
                        logger.info(f"AI Router: Final response generated: {len(final_response)} characters")
                        
                        yield {
                            "type": "complete",
                            "response": final_response,
                            "is_complete": True,
                            "metadata": {
                                "conversation_id": thread_id,
                                "workflow": "router",
                                "state_data": chunk
                            }
                        }
            
            logger.info(f"AI Router: Workflow completed for thread {thread_id}")
            
        except Exception as e:
            logger.error(f"AI Router: Error processing request: {e}")
            yield {
                "type": "error",
                "message": f"AI Router processing failed: {str(e)}",
                "error": str(e),
                "metadata": {"workflow": "router"}
            }

