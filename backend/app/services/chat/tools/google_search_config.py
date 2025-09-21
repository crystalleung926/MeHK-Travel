"""
Google Custom Search API Configuration Helper

This module helps configure and validate Google Custom Search API settings
for the web search tools.
"""

import os
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)


class GoogleSearchConfig:
    """Configuration helper for Google Custom Search API"""
    
    @staticmethod
    def get_api_config() -> Dict[str, Any]:
        """Get Google Custom Search API configuration"""
        config = {
            "api_key": os.getenv("CUSTOM_SEARCH_KEY", ""),
            "search_engine_id": os.getenv("GOOGLE_SEARCH_ENGINE_ID", ""),
            "base_url": "https://www.googleapis.com/customsearch/v1"
        }
        
        # Validate configuration
        if not config["api_key"]:
            logger.warning("CUSTOM_SEARCH_KEY environment variable not set")
        if not config["search_engine_id"]:
            logger.warning("GOOGLE_SEARCH_ENGINE_ID environment variable not set")
            
        return config
    
    @staticmethod
    def is_configured() -> bool:
        """Check if Google Custom Search API is properly configured"""
        config = GoogleSearchConfig.get_api_config()
        return bool(config["api_key"] and config["search_engine_id"])
    
    @staticmethod
    def get_search_params(query: str, max_results: int = 5, search_type: str = "general") -> Dict[str, Any]:
        """Get search parameters for Google Custom Search API"""
        config = GoogleSearchConfig.get_api_config()
        
        if not GoogleSearchConfig.is_configured():
            return {}
        
        params = {
            "key": config["api_key"],
            "cx": config["search_engine_id"],
            "q": query,
            "num": min(max_results, 10),  # Google API max is 10
            "gl": "hk",  # Hong Kong location
            "hl": "zh-TW",  # Traditional Chinese language
            "safe": "active",  # Safe search
            "lr": "lang_zh-TW",  # Language restriction to Traditional Chinese
            "cr": "countryHK",  # Country restriction to Hong Kong
        }
        
        # Add search type specific parameters
        if search_type == "events":
            params["sort"] = "date"
            # Add event-specific query modifiers
            if not any(keyword in query.lower() for keyword in ["活動", "event", "節慶", "festival"]):
                params["q"] = f"{query} 活動"
        elif search_type == "places":
            params["sort"] = "relevance"
            # Add place-specific query modifiers
            if not any(keyword in query.lower() for keyword in ["地方", "place", "餐廳", "restaurant", "景點", "attraction"]):
                params["q"] = f"{query} 香港"
        
        return params
    
    @staticmethod
    def get_quota_info() -> Dict[str, Any]:
        """Get information about API quota usage"""
        # Note: Google Custom Search API provides 100 free searches per day
        # This is a placeholder for quota tracking
        return {
            "daily_limit": 100,
            "remaining_searches": "Unknown",  # Would need to track this
            "reset_time": "Daily at midnight PST"
        }


def validate_google_search_setup() -> bool:
    """Validate that Google Custom Search API is properly set up"""
    config = GoogleSearchConfig.get_api_config()
    
    if not config["api_key"]:
        logger.error("❌ CUSTOM_SEARCH_KEY not found in environment variables")
        return False
    
    if not config["search_engine_id"]:
        logger.error("❌ GOOGLE_SEARCH_ENGINE_ID not found in environment variables")
        return False
    
    logger.info("✅ Google Custom Search API configuration found")
    return True


def get_setup_instructions() -> str:
    """Get instructions for setting up Google Custom Search API"""
    return """
    Google Custom Search API Setup Instructions:
    
    1. Go to Google Cloud Console: https://console.cloud.google.com/
    2. Enable the Custom Search API
    3. Create credentials (API Key)
    4. Create a Custom Search Engine at: https://cse.google.com/
    5. Set environment variables:
       - CUSTOM_SEARCH_KEY=your_api_key_here
       - GOOGLE_SEARCH_ENGINE_ID=your_search_engine_id_here
    
    Note: Free tier provides 100 searches per day
    """
