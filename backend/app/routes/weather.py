from flask import Blueprint, request, current_app
from app.services.weather_service import HongKongWeatherService
from app.models.response import FlaskResponse
import logging

weather_bp = Blueprint('weather', __name__)

# Initialize weather service (database version)
weather_service = HongKongWeatherService()

@weather_bp.route('/current', methods=['GET'])
def get_current_weather():
    """Get current weather information for Hong Kong"""
    try:
        location = request.args.get('location', 'Hong Kong')
        include_warnings = request.args.get('include_warnings', 'true').lower() == 'true'
        
        current_app.logger.info(f"Getting current weather for {location}, warnings: {include_warnings}")
        
        # Get current weather data
        current_weather = weather_service.get_current_weather(location)
        
        if not current_weather:
            # Try to update weather data if not available
            try:
                weather_service.update_weather_forecasts()
                current_weather = weather_service.get_current_weather(location)
            except Exception as e:
                current_app.logger.warning(f"Failed to update weather data: {e}")
        
        if not current_weather:
            return FlaskResponse.internal_error("Weather data not available")
        
        # Format weather data for frontend
        weather_data = {
            "location": location,
            "temperature": current_weather.temperature_avg or current_weather.temperature_max or 0,
            "condition": current_weather.weather_condition or "Unknown",
            "humidity": current_weather.humidity_avg or 0,
            "wind_speed": current_weather.wind_speed or 0,
            "uv_index": 5,  # Default UV index
            "timestamp": current_weather.created_at.isoformat() if current_weather.created_at else None
        }
        
        return FlaskResponse.success(
            data=weather_data,
            message="Current weather retrieved successfully"
        )
        
    except Exception as e:
        current_app.logger.error(f"Get current weather error: {e}")
        return FlaskResponse.internal_error(f"Failed to get current weather: {str(e)}")

@weather_bp.route('/forecast', methods=['GET'])
def get_weather_forecast():
    """Get weather forecast for Hong Kong"""
    try:
        location = request.args.get('location', 'Hong Kong')
        days = int(request.args.get('days', 9))  # Default to 9 days
        
        current_app.logger.info(f"Getting {days}-day weather forecast for {location}")
        
        # Get weather forecasts
        forecasts = weather_service.get_week_forecast(location)
        
        # Limit to requested number of days
        if len(forecasts) > days:
            forecasts = forecasts[:days]
        
        # Format forecast data
        forecast_data = []
        for forecast in forecasts:
            forecast_data.append({
                "date": forecast.forecast_date.isoformat(),
                "temperature_min": forecast.temperature_min,
                "temperature_max": forecast.temperature_max,
                "temperature_avg": forecast.temperature_avg,
                "humidity_avg": forecast.humidity_avg,
                "weather_condition": forecast.weather_condition,
                "weather_description": forecast.weather_description,
                "wind_speed": forecast.wind_speed,
                "wind_direction": forecast.wind_direction,
                "precipitation_probability": forecast.precipitation_probability
            })
        
        return FlaskResponse.success(
            data={
                "location": location,
                "forecast_days": len(forecast_data),
                "forecasts": forecast_data
            },
            message=f"{len(forecast_data)}-day weather forecast retrieved successfully"
        )
        
    except Exception as e:
        current_app.logger.error(f"Get weather forecast error: {e}")
        return FlaskResponse.internal_error(f"Failed to get weather forecast: {str(e)}")


@weather_bp.route('/warnings', methods=['GET'])
def get_critical_warnings():
    """Get critical weather warnings (typhoon, black rain, etc.)"""
    try:
        # Get weather warnings from service
        warnings_data = weather_service.get_weather_warnings()
        
        return FlaskResponse.success(
            data=warnings_data,
            message="Weather warnings retrieved successfully"
        )
        
    except Exception as e:
        current_app.logger.error(f"Get critical warnings error: {e}")
        return FlaskResponse.internal_error(f"Failed to get critical warnings: {str(e)}")

@weather_bp.route('/health', methods=['GET'])
def health_check():
    """Health check for weather service"""
    try:
        current_weather = weather_service.get_current_weather("Hong Kong")
        
        return FlaskResponse.success(
            data={
                "service": "weather",
                "status": "healthy",
                "current_weather_available": current_weather is not None,
                "api_endpoints": [
                    "/api/v1/weather/current",
                    "/api/v1/weather/forecast",
                    "/api/v1/weather/warnings"
                ]
            },
            message="Weather service is healthy"
        )
        
    except Exception as e:
        current_app.logger.error(f"Weather health check error: {e}")
        return FlaskResponse.internal_error(f"Weather service health check failed: {str(e)}")
