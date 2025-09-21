from flask import Blueprint, request, current_app
from app.services.weather_service import HongKongWeatherService
from app.services.scheduler_service import scheduler
from app.models.response import FlaskResponse
import logging

weather_bp = Blueprint('weather', __name__)

# Initialize weather service
weather_service = HongKongWeatherService()

@weather_bp.route('/current', methods=['GET'])
def get_current_weather():
    """Get current weather information for Hong Kong"""
    try:
        location = request.args.get('location', 'Hong Kong')
        include_warnings = request.args.get('include_warnings', 'true').lower() == 'true'
        
        current_app.logger.info(f"Getting current weather for {location}, warnings: {include_warnings}")
        
        # Get weather summary with optional warnings
        weather_summary = weather_service.get_weather_summary(location, include_warnings=include_warnings)
        
        # Get current weather for timestamp
        current_weather = weather_service.get_current_weather(location)
        timestamp = current_weather.created_at.isoformat() if current_weather and current_weather.created_at else None
        
        return FlaskResponse.success(
            data={
                "location": location,
                "weather_summary": weather_summary,
                "timestamp": timestamp
            },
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
        warnings = weather_service.get_critical_warnings()
        
        return FlaskResponse.success(
            data={
                "warnings": warnings,
                "has_warnings": bool(warnings),
                "location": "Hong Kong"
            },
            message="Critical warnings retrieved successfully"
        )
        
    except Exception as e:
        current_app.logger.error(f"Get critical warnings error: {e}")
        return FlaskResponse.internal_error(f"Failed to get critical warnings: {str(e)}")

@weather_bp.route('/health', methods=['GET'])
def health_check():
    """Health check for weather service"""
    try:
        current_weather = weather_service.get_current_weather()
        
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
