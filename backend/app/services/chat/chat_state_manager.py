from typing import Dict, Any, Optional, AsyncGenerator, List
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage, BaseMessage
import logging
from .states.conversation_state import ConversationState
from .nodes import (
    TextProcessingNode,
    LLMResponseNode,
    ToolCallNode,
    VoiceOutputNode,
    ErrorHandlingNode
)
import asyncio
import json

logger = logging.getLogger(__name__)


class ChatStateManager:
    """Manages the LangGraph workflow for chat conversations"""
    
    def __init__(self, llm, llm_with_tools):
        self.llm = llm
        self.llm_with_tools = llm_with_tools
        self._initialize_nodes()
        self.graph = self._build_graph()
    
    def _initialize_nodes(self):
        """Initialize all chat nodes with LLM instances"""
        self.text_processing_node = TextProcessingNode()
        self.llm_response_node = LLMResponseNode(self.llm_with_tools)
        self.tool_call_node = ToolCallNode()
        self.voice_output_node = VoiceOutputNode()
        self.error_handling_node = ErrorHandlingNode()
    
    def _build_graph(self) -> StateGraph:
        """Build the LangGraph workflow"""
        graph = StateGraph(ConversationState)
        
        # Add all nodes
        self._add_nodes(graph)
        
        # Add all edges
        self._add_edges(graph)
        
        
        return graph
    
    def _add_nodes(self, graph: StateGraph) -> None:
        """Add all nodes to the graph"""
        graph.add_node("text_processing", self.text_processing_node.process)
        graph.add_node("llm_response", self.llm_response_node.process)
        graph.add_node("tool_call", self.tool_call_node.process)
        graph.add_node("voice_output", self.voice_output_node.process)
        graph.add_node("error_handling", self.error_handling_node.process)
    
    def _add_edges(self, graph: StateGraph) -> None:
        """Add all edges to the graph"""
        # Set entry point
        graph.set_entry_point("text_processing")
        
        # Text processing -> LLM reasoning (with system message)
        graph.add_edge("text_processing", "llm_response")
        
        # LLM reasoning -> Tool call or Voice output (conditional)
        graph.add_conditional_edges(
            "llm_response",
            self._should_use_tools,
            {
                "tool_call": "tool_call",
                "voice_output": "voice_output"
            }
        )
        
        # Tool call -> LLM reasoning (to process tool results)
        graph.add_edge("tool_call", "llm_response")
        
        # Voice output -> End
        graph.add_edge("voice_output", END)
        
        # Error handling
        graph.add_conditional_edges(
            "error_handling",
            self._should_retry,
            {
                "retry": "text_processing",
                "end": END
            }
        )
    
    def _should_use_tools(self, state: ConversationState) -> str:
        """Determine if tools should be used based on LLM response"""
        # Check if we already have a final response
        if state.final_response:
            logger.info("Final response already exists, going to voice output")
            return "voice_output"
        
        # Check if we have too many tool calls (prevent infinite loops)
        if len(state.tool_results) >= 10:  # Increased limit to 10 tool executions for complex workflows
            logger.warning(f"Too many tool calls ({len(state.tool_results)}), forcing final response")
            return "voice_output"
        
        # Check if we've already searched for similar information recently
        recent_tools = [result.get("tool_name", "") for result in state.tool_results[-3:]]  # Last 3 tools
        if len(recent_tools) >= 3 and all("search" in tool or "web_search" in tool for tool in recent_tools):
            logger.warning("Too many consecutive searches, forcing final response")
            return "voice_output"
        
        # If we have tool calls, execute tools
        if state.tool_calls:
            logger.info(f"Executing {len(state.tool_calls)} tool calls")
            return "tool_call"
        # No tool calls, go to voice output (final response)
        else:
            logger.info("No tool calls, generating final response")
            return "voice_output"
    
    def _should_retry(self, state: ConversationState) -> str:
        """Determine if we should retry or end the conversation"""
        if state.should_retry():
            return "retry"
        return "end"
    
    async def process_conversation(self, conversation_state: ConversationState) -> Dict[str, Any]:
        """Process a complete conversation flow with LangGraph memory"""
        # Create thread ID for memory persistence
        thread_id = f"{conversation_state.user_id}_{conversation_state.session_id}"
        config = {"configurable": {"thread_id": thread_id}}
        
        # Run the graph with memory checkpointing using streaming
        logger.info(f"Starting LangGraph execution for session {conversation_state.session_id}, user {conversation_state.user_id}")
        logger.info(f"User input: {conversation_state.user_input[:100]}...")
        
        # Use streaming instead of single invoke
        final_result = None
        async for chunk in self.graph.astream(conversation_state, config, stream_mode="values"):
            final_result = chunk
            logger.info(f"Processing node: {chunk.get('current_node', 'unknown')}")
        
        logger.info(f"LangGraph execution completed for session {conversation_state.session_id}")
        if final_result and final_result.get('final_response'):
            logger.info(f"Generated response length: {len(final_result['final_response'])} characters")
        if final_result and final_result.get('tool_calls'):
            logger.info(f"Tools used: {[tool.get('name', 'unknown') for tool in final_result['tool_calls']]}")
        
        return {
            "final_response": final_result.get('final_response') if final_result else None,
            "voice_url": final_result.get('voice_data') if final_result else None,
            "is_complete": final_result.get('is_complete', True) if final_result else True,
            "error": final_result.get('error') if final_result else None,
            "metadata": final_result.get('metadata', {}) if final_result else {}
        }
    
    async def resume_with_human_input(self, user_id: str, session_id: str, human_input: str) -> Dict[str, Any]:
        """Resume execution with human input using LangGraph Command"""
        try:
            from langgraph.types import Command
            
            thread_id = f"{user_id}_{session_id}"
            config = {"configurable": {"thread_id": thread_id}}
            
            # Create Command with human input
            command = Command(resume={"selected_event": human_input})
            
            # Resume execution using streaming
            final_result = None
            async for chunk in self.graph.astream(command, config, stream_mode="values"):
                final_result = chunk
            
            return {
                "final_response": final_result.get('final_response') if final_result else None,
                "voice_url": final_result.get('voice_data') if final_result else None,
                "is_complete": final_result.get('is_complete', True) if final_result else True,
                "error": final_result.get('error') if final_result else None,
                "metadata": final_result.get('metadata', {}) if final_result else {}
            }
            
        except Exception as e:
            return {"error": f"Failed to resume with human input: {str(e)}"}
    
    
