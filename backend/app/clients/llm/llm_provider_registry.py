from typing import Dict, Optional
from .base_client import LLMClient
import logging

logger = logging.getLogger(__name__)


class LLMProviderRegistry:
    """Simple registry for managing LLM providers"""
    
    _instance = None
    _providers: Dict[str, LLMClient] = {}
    _model_to_provider: Dict[str, str] = {}  # Maps model names to provider names
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(LLMProviderRegistry, cls).__new__(cls)
        return cls._instance
    
    @classmethod
    def get_instance(cls):
        """Get the singleton instance"""
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance
    
    def register_provider(self, provider_name: str, client: LLMClient) -> bool:
        """Register a provider with the registry and map its models"""
        try:
            self._providers[provider_name] = client
            
            # Map all models from this provider
            models = client.get_models()
            for model_name in models:
                self._model_to_provider[model_name] = provider_name
            
            logger.info(f"Registered provider: {provider_name} with {len(models)} models")
            return True
        except Exception as e:
            logger.error(f"Failed to register provider {provider_name}: {e}")
            return False
    
    def get_llm(self, model_name: str, **kwargs):
        """Get an LLM instance by model name (automatically finds provider)"""
        if model_name not in self._model_to_provider:
            available_models = list(self._model_to_provider.keys())
            raise ValueError(f"Model {model_name} not found. Available models: {available_models}")
        
        provider_name = self._model_to_provider[model_name]
        provider = self._providers[provider_name]
        return provider.get_llm(model_name, **kwargs)
