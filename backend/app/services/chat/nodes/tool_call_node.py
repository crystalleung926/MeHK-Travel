from typing import Dict, Any
from ..states.conversation_state import ConversationState
from app.services.tool_registry_service import ToolRegistryService
import logging

logger = logging.getLogger(__name__)


class ToolCallNode:
    """Node for executing tool calls if needed"""
    
    def __init__(self):
        self.tool_registry = ToolRegistryService()
    
    def process(self, state: ConversationState) -> ConversationState:
        """Execute tool calls if needed"""
        logger.info(f"🔧 Starting tool call node for session {state.session_id}")
        logger.info(f"Tool calls in state: {state.tool_calls}")
        try:
            if not state.tool_calls:
                logger.info(f"No tool calls to execute for session {state.session_id}")
                return state
            
            logger.info(f"Executing {len(state.tool_calls)} tool calls for session {state.session_id}")
            
            # Execute each tool call
            tool_results = []
            for i, tool_call in enumerate(state.tool_calls):
                tool_name = tool_call.get("name")
                tool_args = tool_call.get("args", {})
                tool_id = tool_call.get("id")
                
                logger.info(f"Executing tool {i+1}/{len(state.tool_calls)}: {tool_name} with args: {tool_args}")
                
                # Create a status message for this tool execution
                from langchain_core.messages import AIMessage
                tool_status_message = AIMessage(
                    content=f"🔧 Using {tool_name}...",
                    tool_calls=[]
                )
                
                # Get the tool from registry
                logger.info(f"🔍 Looking for tool: '{tool_name}' in registry")
                available_tools = self.tool_registry.get_tool_names()
                logger.info(f"📋 Available tools: {available_tools}")
                tool_func = self.tool_registry.get_tool(tool_name)
                if not tool_func:
                    logger.error(f"❌ Tool '{tool_name}' not found in registry. Available tools: {available_tools}")
                    tool_results.append(f"Error: Tool {tool_name} not found")
                    continue
                
                try:
                    # Execute the tool using invoke method for BaseTool objects
                    result = tool_func.invoke(tool_args)
                    
                    # Parse JSON result if it's a string
                    parsed_result = result
                    if isinstance(result, str):
                        try:
                            import json
                            parsed_result = json.loads(result)
                        except json.JSONDecodeError:
                            # Keep as string if not JSON
                            parsed_result = result
                    
                    # Use the centralized tool result handler
                    from app.services.chat.tool_result_handler import ToolResultHandler
                    ToolResultHandler.handle_tool_result(tool_name, parsed_result, state)
                    
                    tool_results.append(parsed_result)
                    logger.info(f"Tool {tool_name} executed successfully")
                except Exception as e:
                    logger.error(f"Tool {tool_name} execution failed: {e}")
                    tool_results.append(f"Error executing {tool_name}: {str(e)}")
            
            logger.info(f"✅ Tool calls completed for session {state.session_id}")
            
            # Create tool messages and append to conversation
            from langchain_core.messages import ToolMessage
            
            tool_messages = []
            tool_results_list = []
            for i, (tool_call, tool_result) in enumerate(zip(state.tool_calls, tool_results)):
                # Get the tool_call_id from the original tool call
                tool_call_id = tool_call.get("id")
                if not tool_call_id:
                    logger.warning(f"Tool call {i} missing ID, generating one")
                    tool_call_id = f"call_{i}_{tool_call.get('name', 'unknown')}"
                
                logger.info(f"Creating tool message for tool_call_id: {tool_call_id}")
                
                # Create JSON string content for direct parsing
                from app.services.chat.tool_result_handler import ToolResultHandler
                tool_content = ToolResultHandler.create_tool_message_content(
                    tool_call.get("name", "unknown_tool"), 
                    tool_result
                )
                
                tool_message = ToolMessage(
                    content=tool_content,
                    tool_call_id=tool_call_id,
                    name=tool_call.get("name", "unknown_tool")
                )
                tool_messages.append(tool_message)
                
                # Store tool result as dictionary for state
                tool_results_list.append({
                    "tool_name": tool_call.get("name", "unknown_tool"),
                    "tool_call_id": tool_call_id,
                    "result": tool_result,  # Keep parsed result
                    "success": not str(tool_result).startswith("Error")
                })
            
            # Check if any tool result requires human intervention
            intervention_required = False
            intervention_data = {}
            
            for tool_result in tool_results_list:
                if isinstance(tool_result.get("result"), dict):
                    result_data = tool_result["result"]
                    if result_data.get("intervention_required"):
                        intervention_required = True
                        intervention_data = {
                            "type": result_data.get("intervention_type", "general"),
                            "message": result_data.get("message", "I need your input to continue."),
                            "action": result_data.get("action", ""),
                            "destination": result_data.get("destination"),
                            "context": {
                                "tool_name": tool_result.get("tool_name"),
                                "original_error": result_data.get("error")
                            }
                        }
                        break
            
            # Update state with tool results and new messages
            updated_messages = state.messages + tool_messages
            logger.info(f"Added {len(tool_messages)} tool messages to conversation")
            
            return state.update(
                messages=updated_messages,
                tool_results=tool_results_list,
                tool_calls=[],  # Clear tool calls after execution
                intervention_required=intervention_required,
                intervention_data=intervention_data,
                metadata={
                    **state.metadata,
                    "tools_executed": len(state.tool_calls),
                    "tool_results_count": len(tool_results)
                }
            )
        except Exception as e:
            logger.error(f"❌ Tool calls failed for session {state.session_id}: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
