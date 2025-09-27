"""
API Configuration Module

This module handles all API key configuration and validation.
It ensures that required API keys are available at startup.
"""

import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)

class APIConfig:
    """Centralized API configuration management"""
    
    # Google Maps API Keys
    GOOGLE_MAPS_API_KEY: Optional[str] = None
    GOOGLE_API_KEY: Optional[str] = None
    
    # Other API Keys
    OPENROUTER_KEY: Optional[str] = None
    GOOGLE_SEARCH_ENGINE_ID: Optional[str] = None
    
    @classmethod
    def load_from_env(cls) -> bool:
        """
        Load API keys from environment variables
        
        Returns:
            bool: True if all required keys are loaded, False otherwise
        """
        logger.info("🔑 Loading API configuration from environment...")
        
        # Load Google Maps API key (primary)
        cls.GOOGLE_MAPS_API_KEY = os.getenv('GOOGLE_MAPS_API_KEY')
        if not cls.GOOGLE_MAPS_API_KEY:
            # Try alternative environment variable
            cls.GOOGLE_MAPS_API_KEY = os.getenv('GOOGLE_API_KEY')
        
        # Load other API keys
        cls.GOOGLE_API_KEY = os.getenv('GOOGLE_API_KEY')
        cls.OPENROUTER_KEY = os.getenv('OPENROUTER_KEY')
        cls.GOOGLE_SEARCH_ENGINE_ID = os.getenv('GOOGLE_SEARCH_ENGINE_ID')
        
        # Validate required keys
        missing_keys = []
        
        if not cls.GOOGLE_MAPS_API_KEY:
            missing_keys.append('GOOGLE_MAPS_API_KEY')
        
        if not cls.OPENROUTER_KEY:
            missing_keys.append('OPENROUTER_KEY')
        
        if missing_keys:
            logger.error(f"❌ Missing required API keys: {', '.join(missing_keys)}")
            logger.error("Please set the following environment variables:")
            for key in missing_keys:
                logger.error(f"  - {key}")
            return False
        
        logger.info("✅ All required API keys loaded successfully")
        logger.info(f"🗺️ Google Maps API Key: {'*' * 20}{cls.GOOGLE_MAPS_API_KEY[-4:] if cls.GOOGLE_MAPS_API_KEY else 'None'}")
        logger.info(f"🤖 OpenRouter API Key: {'*' * 20}{cls.OPENROUTER_KEY[-4:] if cls.OPENROUTER_KEY else 'None'}")
        
        return True
    
    @classmethod
    def get_google_maps_api_key(cls) -> str:
        """
        Get the Google Maps API key
        
        Returns:
            str: The Google Maps API key
            
        Raises:
            ValueError: If the API key is not configured
        """
        if not cls.GOOGLE_MAPS_API_KEY:
            raise ValueError("Google Maps API key is not configured. Please set GOOGLE_MAPS_API_KEY environment variable.")
        return cls.GOOGLE_MAPS_API_KEY
    
    @classmethod
    def get_google_api_key(cls) -> str:
        """
        Get the Google API key (for Places, Search, etc.)
        
        Returns:
            str: The Google API key
            
        Raises:
            ValueError: If the API key is not configured
        """
        if not cls.GOOGLE_API_KEY:
            raise ValueError("Google API key is not configured. Please set GOOGLE_API_KEY environment variable.")
        return cls.GOOGLE_API_KEY
    
    @classmethod
    def get_openrouter_key(cls) -> str:
        """
        Get the OpenRouter API key
        
        Returns:
            str: The OpenRouter API key
            
        Raises:
            ValueError: If the API key is not configured
        """
        if not cls.OPENROUTER_KEY:
            raise ValueError("OpenRouter API key is not configured. Please set OPENROUTER_KEY environment variable.")
        return cls.OPENROUTER_KEY
    
    @classmethod
    def is_google_maps_configured(cls) -> bool:
        """Check if Google Maps API is configured"""
        return cls.GOOGLE_MAPS_API_KEY is not None
    
    @classmethod
    def is_google_api_configured(cls) -> bool:
        """Check if Google API is configured"""
        return cls.GOOGLE_API_KEY is not None
    
    @classmethod
    def is_openrouter_configured(cls) -> bool:
        """Check if OpenRouter API is configured"""
        return cls.OPENROUTER_KEY is not None

# Initialize the configuration
def initialize_api_config() -> bool:
    """
    Initialize API configuration at startup
    
    Returns:
        bool: True if configuration loaded successfully, False otherwise
    """
    return APIConfig.load_from_env()
