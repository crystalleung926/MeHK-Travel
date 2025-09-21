from typing import List
from .base_client import LLMClient
from ...clients.aws_client import aws_client
import logging

logger = logging.getLogger(__name__)


class BedrockClient(LLMClient):
    """AWS Bedrock client implementation using ChatBedrock interface"""
    
    def __init__(self):
        self.aws_client = aws_client
    
    def get_models(self) -> List[str]:
        """Get list of available models from Bedrock"""
        try:
            return self.aws_client.get_available_bedrock_models()
        except Exception as e:
            logger.error(f"Failed to get available models: {e}")
            return []
    
    def get_llm(self, model_name: str, **kwargs):
        """Create an LLM instance for the specified model"""
        from langchain_aws import ChatBedrock
        
        return ChatBedrock(
            model_id=model_name,
            **kwargs
        )