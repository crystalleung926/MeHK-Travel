from abc import ABC, abstractmethod
from typing import List, Any


class LLMClient(ABC):
    """Abstract base class for LLM clients"""
    
    @abstractmethod
    def get_models(self) -> List[str]:
        """Get list of available model names from this provider"""
        pass
    
    @abstractmethod
    def get_llm(self, model_name: str, **kwargs) -> Any:
        """Get an LLM instance for the specified model (ChatOpenAI for OpenAI, ChatBedrock for Bedrock)"""
        pass
