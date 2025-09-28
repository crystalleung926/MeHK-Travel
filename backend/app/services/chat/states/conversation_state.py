from typing import Dict, List, Optional, Any, Annotated
from pydantic import BaseModel
from langgraph.graph.message import add_messages
from langchain_core.messages import BaseMessage






class ConversationState(BaseModel):
    """Single conversation state that flows through LangGraph"""
    # LangGraph message handling
    messages: Annotated[List[BaseMessage], add_messages] = []
    
    # Session management
    user_id: Optional[str] = None
    session_id: Optional[str] = None
    
    
    
    # Processing data
    user_input: Optional[str] = None
    processed_text: Optional[str] = None
    tool_calls: List[Dict[str, Any]] = []
    tool_results: List[Dict[str, Any]] = []
    final_response: Optional[str] = None
    voice_data: Optional[bytes] = None
    
    # Structured data (populated by tools)
    events: List[Dict[str, Any]] = []
    places: List[Dict[str, Any]] = []
    weather: List[Dict[str, Any]] = []
    routes: List[Dict[str, Any]] = []
    
    # Streaming control
    is_stream: bool = False
    
    # Context and metadata
    context: Dict[str, Any] = {}
    metadata: Dict[str, Any] = {}
    human_intervention_required: bool = False
    last_tool_processed: bool = False
    
    # Workflow type detection
    workflow_type: Optional[str] = None  # "router" for AI Router, "planner" for AI Planner, None for default
    
    # Streaming data
    streaming_response: Optional[str] = None
    streaming_chunks: List[Dict[str, Any]] = []
    streaming_complete: bool = False
    
    # Human intervention
    intervention_required: bool = False
    intervention_data: Dict[str, Any] = {}
    waiting_for_user_input: bool = False
    intervention_type: Optional[str] = None
    
    # Flow control
    is_complete: bool = False
    error_count: int = 0
    max_retries: int = 3
    error: Optional[str] = None
    
    model_config = {"arbitrary_types_allowed": True}
    
    def should_retry(self) -> bool:
        """Check if we should retry the current operation"""
        return self.error_count < self.max_retries
    
    def get_thread_id(self) -> str:
        """Get the thread ID for LangGraph checkpointing"""
        return f"{self.user_id}_{self.session_id}"
    
    def update(self, **kwargs) -> 'ConversationState':
        """Update the conversation state with any combination of fields"""
        # Prepare update data
        update_data = {}
        context_updates = {}
        
        for key, value in kwargs.items():
            if hasattr(self, key):
                update_data[key] = value
            else:
                # If it's not a direct attribute, it might be a context update
                if key.startswith('context_'):
                    context_key = key[8:]  # Remove 'context_' prefix
                    context_updates[context_key] = value
                else:
                    # Add to context if not a direct attribute
                    context_updates[key] = value
        
        # Update context if there are context updates
        if context_updates:
            new_context = {**self.context, **context_updates}
            update_data['context'] = new_context
        
        # Use model_copy for Pydantic v2 compatibility
        return self.model_copy(update=update_data)