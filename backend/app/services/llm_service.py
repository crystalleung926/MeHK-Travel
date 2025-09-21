from ..clients.llm.llm_provider_registry import LLMProviderRegistry
from ..clients.llm.openrouter_client import OpenRouterClient
import logging

logger = logging.getLogger(__name__)


class LLMService:
    """Service for managing LLM providers"""
    
    def __init__(self):
        self.provider_registry = LLMProviderRegistry.get_instance()
        self._initialize_providers()
    
    def _initialize_providers(self):
        """Initialize and register all available LLM providers"""
        try:
            # Initialize OpenRouter client
            openrouter_client = OpenRouterClient()
            self.provider_registry.register_provider("openrouter", openrouter_client)
            
            # TODO: Add Bedrock client when AWS credentials are properly configured
            # bedrock_client = BedrockClient()
            # self.provider_registry.register_provider("bedrock", bedrock_client)
            
            logger.info("LLM providers initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize providers: {e}")
    
    def get_llm(self, model_name: str, **kwargs):
        """Get an LLM instance by model name (automatically finds provider)"""
        return self.provider_registry.get_llm(model_name, **kwargs)
   