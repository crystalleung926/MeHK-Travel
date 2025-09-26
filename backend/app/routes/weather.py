from flask import Blueprint, request, current_app
from datetime import datetime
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
        lang = request.args.get('lang', 'en')
        
        current_app.logger.info(f"Getting current weather for {location}, warnings: {include_warnings}")
        
        # Get current weather data
        current_weather = weather_service.get_current_weather(location, lang)
        
        if not current_weather:
            # Try to update weather data if not available
            try:
                weather_service.update_weather_forecasts(lang=lang)
                current_weather = weather_service.get_current_weather(location, lang)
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
        # Optional language parameter for consistency (not used directly here)
        lang = request.args.get('lang', 'en')
        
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
        lang = request.args.get('lang', 'en')
        # Get weather warnings from service
        warnings_data = weather_service.get_weather_warnings(lang=lang)
        
        return FlaskResponse.success(
            data=warnings_data,
            message="Weather warnings retrieved successfully"
        )
        
    except Exception as e:
        current_app.logger.error(f"Get critical warnings error: {e}")
        return FlaskResponse.internal_error(f"Failed to get critical warnings: {str(e)}")

@weather_bp.route('/date/<string:date_str>', methods=['GET'])
def get_weather_by_date(date_str):
    """Get weather for a specific date"""
    try:
        from datetime import datetime
        
        # Parse date string (expecting YYYY-MM-DD format)
        target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        location = request.args.get('location', 'Hong Kong')
        lang = request.args.get('lang', 'en')
        
        current_app.logger.info(f"Getting weather for {target_date} in {location}")
        
        # Get weather for the specific date
        weather = weather_service.get_weather_for_date(target_date, location, lang)
        
        if not weather:
            return FlaskResponse.error("Weather data not available for this date", 404)
        
        # Format weather data for frontend
        weather_data = {
            "location": location,
            "date": target_date.isoformat(),
            "temperature": weather.get('temperature_avg') or weather.get('temperature_max') or 0,
            "condition": weather.get('weather_condition') or "Unknown",
            "humidity": weather.get('humidity_avg') or 0,
            "wind_speed": weather.get('wind_speed') or 0,
            "uv_index": weather.get('uv_index') or 0,
            "temperature_min": weather.get('temperature_min'),
            "temperature_max": weather.get('temperature_max'),
            "precipitation_probability": weather.get('precipitation_probability'),
            "timestamp": weather.get('created_at').isoformat() if weather.get('created_at') else None
        }
        
        return FlaskResponse.success(
            data=weather_data,
            message=f"Weather for {target_date} retrieved successfully"
        )
        
    except ValueError:
        return FlaskResponse.error("Invalid date format. Use YYYY-MM-DD", 400)
    except Exception as e:
        current_app.logger.error(f"Get weather by date error: {e}")
        return FlaskResponse.internal_error(f"Failed to get weather for date: {str(e)}")

@weather_bp.route('/force-update', methods=['POST'])
def force_update_weather():
    """Force update all weather data from APIs"""
    try:
        current_app.logger.info("Force updating weather data...")
        lang = request.args.get('lang', 'en')
        
        # Update current weather
        current_weather = weather_service.get_current_weather("Hong Kong", lang)
        current_updated = current_weather is not None
        
        # Update forecast data
        forecast_data = weather_service.get_week_forecast("Hong Kong")
        forecast_updated = len(forecast_data) > 0
        
        # Update warnings
        warnings = weather_service.get_critical_warnings(lang=lang)
        warnings_updated = warnings is not None
        
        return FlaskResponse.success(
            data={
                "current_weather_updated": current_updated,
                "forecast_updated": forecast_updated,
                "warnings_updated": warnings_updated,
                "forecast_count": len(forecast_data) if forecast_data else 0,
                "timestamp": datetime.now().isoformat()
            },
            message="Weather data force update completed"
        )
        
    except Exception as e:
        current_app.logger.error(f"Weather force update error: {e}")
        return FlaskResponse.internal_error(f"Weather force update failed: {str(e)}")

@weather_bp.route('/clear-cache', methods=['DELETE'])
def clear_weather_cache():
    """Clear all cached weather data from database"""
    try:
        current_app.logger.info("Clearing weather cache...")
        
        # Clear all weather data from database
        cleared_count = weather_service.db.clear_all_weather_data()
        
        return FlaskResponse.success(
            data={
                "cleared_records": cleared_count,
                "timestamp": datetime.now().isoformat()
            },
            message="Weather cache cleared successfully"
        )
        
    except Exception as e:
        current_app.logger.error(f"Weather cache clear error: {e}")
        return FlaskResponse.internal_error(f"Weather cache clear failed: {str(e)}")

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
                    "/api/v1/weather/warnings",
                    "/api/v1/weather/date/<date>",
                    "/api/v1/weather/force-update",
                    "/api/v1/weather/clear-cache"
                ]
            },
            message="Weather service is healthy"
        )
        
    except Exception as e:
        current_app.logger.error(f"Weather health check error: {e}")
        return FlaskResponse.internal_error(f"Weather service health check failed: {str(e)}")


@weather_bp.route('/rainfall-2h', methods=['GET'])
def get_two_hour_rainfall():
    """Get best-effort 2-hour rainfall outlook (observations + PSR)."""
    try:
        lang = request.args.get('lang', 'en')
        result = weather_service.get_two_hour_rainfall_forecast(lang=lang)
        return FlaskResponse.success(
            data=result,
            message="2-hour rainfall outlook retrieved successfully"
        )
    except Exception as e:
        current_app.logger.error(f"Get 2-hour rainfall outlook error: {e}")
        return FlaskResponse.internal_error(f"Failed to get 2-hour rainfall outlook: {str(e)}")


@weather_bp.route('/insights', methods=['GET'])
def get_weather_insights():
    """Return cached AI insights (warning summaries and strategies)."""
    try:
        lang = request.args.get('lang', 'tc')
        data = weather_service.get_ai_insights(lang=lang)
        return FlaskResponse.success(
            data=data,
            message="Weather AI insights"
        )
    except Exception as e:
        current_app.logger.error(f"Get weather insights error: {e}")
        return FlaskResponse.internal_error(f"Failed to get weather insights: {str(e)}")
    