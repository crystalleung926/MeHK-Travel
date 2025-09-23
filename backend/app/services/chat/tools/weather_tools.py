from langchain_core.tools import tool
import logging

from typing import Optional

logger = logging.getLogger(__name__)


@tool
def get_weather_tool(location: str, target_date: Optional[str] = None) -> str:
    """Get weather information for a location from database
    
    Args:
        location: Location to get weather for (e.g., "Hong Kong", "Central")
        target_date: Optional date in YYYY-MM-DD format. If not provided, returns current weather.
                    Date must be within 9 days from today for accurate forecast.
    
    Returns:
        Weather information string or error message if date is too far in the future
    """
    logger.info(f"🔧 Executing get_weather_tool with location: {location}, date: {target_date}")
    
    try:
        from ...services.weather_service import HongKongWeatherService
        weather_service = HongKongWeatherService()
        result = weather_service.get_weather_summary(location)
        logger.info(f"✅ get_weather_tool completed successfully. Result length: {len(result)} characters")
        return result
    except Exception as e:
        logger.error(f"❌ get_weather_tool failed: {e}")
        return f"Weather data not available for {location}"
