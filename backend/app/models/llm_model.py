from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class LLMProvider(str, Enum):
    """Supported LLM providers"""
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    GOOGLE = "google"
    AZURE = "azure"
    LOCAL = "local"


class LLMModelType(str, Enum):
    """Model types for different use cases"""
    CHAT = "chat"
    COMPLETION = "completion"
    EMBEDDING = "embedding"
    VISION = "vision"
    CODE = "code"


class LLMModelConfig(BaseModel):
    """Configuration for a specific LLM model"""
    name: str = Field(..., description="Model name (e.g., 'gpt-4', 'claude-3-sonnet')")
    provider: LLMProvider = Field(..., description="LLM provider")
    model_type: LLMModelType = Field(..., description="Type of model")
    
    # Core parameters
    max_tokens: int = Field(default=1000, description="Maximum tokens to generate")
    temperature: float = Field(default=0.7, ge=0.0, le=2.0, description="Sampling temperature")
    top_p: float = Field(default=1.0, ge=0.0, le=1.0, description="Nucleus sampling parameter")
    frequency_penalty: float = Field(default=0.0, ge=-2.0, le=2.0, description="Frequency penalty")
    presence_penalty: float = Field(default=0.0, ge=-2.0, le=2.0, description="Presence penalty")
    
    # Advanced parameters
    max_thinking_tokens: Optional[int] = Field(default=None, description="Maximum thinking tokens for reasoning models")
    stop_sequences: List[str] = Field(default_factory=list, description="Stop sequences")
    timeout: int = Field(default=30, description="Request timeout in seconds")
    retry_attempts: int = Field(default=3, description="Number of retry attempts")
    
    # Cost and performance
    cost_per_token: Optional[float] = Field(default=None, description="Cost per token in USD")
    max_requests_per_minute: Optional[int] = Field(default=None, description="Rate limit per minute")
    
    # Model-specific settings
    custom_parameters: Dict[str, Any] = Field(default_factory=dict, description="Provider-specific parameters")
    
    # Metadata
    description: Optional[str] = Field(default=None, description="Model description")
    version: Optional[str] = Field(default=None, description="Model version")
    is_active: bool = Field(default=True, description="Whether model is active")
    
    class Config:
        use_enum_values = True


class LLMModelPreset(BaseModel):
    """Preset configuration for common use cases"""
    name: str = Field(..., description="Preset name")
    description: str = Field(..., description="Preset description")
    model_config: LLMModelConfig = Field(..., description="Model configuration")
    use_case: str = Field(..., description="Intended use case")
    priority: int = Field(default=1, description="Priority for selection (higher = more preferred)")


class LLMModelSubscription(BaseModel):
    """Subscription for model updates and events"""
    subscriber_id: str = Field(..., description="Unique subscriber identifier")
    subscriber_name: str = Field(..., description="Subscriber name")
    callback_url: Optional[str] = Field(default=None, description="Callback URL for notifications")
    subscribed_events: List[str] = Field(default_factory=list, description="Events to subscribe to")
    filters: Dict[str, Any] = Field(default_factory=dict, description="Filter criteria")
    is_active: bool = Field(default=True, description="Whether subscription is active")
    created_at: Optional[str] = Field(default=None, description="Subscription creation timestamp")


class LLMModelEvent(BaseModel):
    """Event for model updates and notifications"""
    event_type: str = Field(..., description="Type of event")
    model_name: str = Field(..., description="Model name")
    provider: LLMProvider = Field(..., description="Provider")
    data: Dict[str, Any] = Field(default_factory=dict, description="Event data")
    timestamp: str = Field(..., description="Event timestamp")
    subscriber_id: Optional[str] = Field(default=None, description="Target subscriber ID")


class LLMModelRequest(BaseModel):
    """Request for LLM model processing"""
    model_name: str = Field(..., description="Model to use")
    messages: List[Dict[str, str]] = Field(..., description="Messages to process")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Override parameters")
    request_id: Optional[str] = Field(default=None, description="Unique request identifier")
    user_id: Optional[str] = Field(default=None, description="User identifier")
    session_id: Optional[str] = Field(default=None, description="Session identifier")


class LLMModelResponse(BaseModel):
    """Response from LLM model processing"""
    model_name: str = Field(..., description="Model used")
    response: str = Field(..., description="Generated response")
    usage: Dict[str, Any] = Field(default_factory=dict, description="Token usage information")
    request_id: Optional[str] = Field(default=None, description="Request identifier")
    processing_time: float = Field(..., description="Processing time in seconds")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional metadata")
    error: Optional[str] = Field(default=None, description="Error message if any")
