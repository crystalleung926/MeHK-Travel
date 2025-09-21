from langchain_core.tools import tool
import logging

logger = logging.getLogger(__name__)


@tool
def get_weather_tool(location: str) -> str:
    """Get weather information for a location from database"""
    logger.info(f"🔧 Executing get_weather_tool with location: {location}")
    try:
        from ...services.weather_service import HongKongWeatherService
        weather_service = HongKongWeatherService()
        result = weather_service.get_weather_summary(location)
        logger.info(f"✅ get_weather_tool completed successfully. Result length: {len(result)} characters")
        return result
    except Exception as e:
        logger.error(f"❌ get_weather_tool failed: {e}")
        return f"Weather data not available for {location}"
