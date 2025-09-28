from typing import List
import os
from .base_client import LLMClient
import logging
from langchain_openai import ChatOpenAI

logger = logging.getLogger(__name__)


class OpenRouterClient(LLMClient):
    """OpenRouter client implementation using ChatOpenAI interface"""
    def __init__(self):
        self.api_key = os.getenv('OPENROUTER_KEY') 
        if not self.api_key:
            raise Exception("OPENROUTER_KEY environment variable not set")
        
    def get_models(self) -> List[str]:
        """Get list of available models from OpenRouter"""
        try:
            # This would typically call OpenRouter's models API
            # For now, return a list of common models including the requested ones
            return [
                "qwen/qwen3-4b:free",
                "qwen/qwen3-14b",
                "qwen/qwen-plus-2025-07-28",
                "qwen/qwen-2.5-72b-instruct:free",
                "qwen/qwen-2.5-32b-instruct", 
                "anthropic/claude-3.5-sonnet",
                "openai/gpt-4o-mini",
            ]
        except Exception as e:
            logger.error(f"Failed to get available models: {e}")
            return []
    
    def get_llm(self, model_name: str, **kwargs):
        """Create an LLM instance for the specified model"""
        return ChatOpenAI(
            model=model_name,
            openai_api_key=self.api_key,
            openai_api_base="https://openrouter.ai/api/v1",
            **kwargs
        )
