import requests
import logging
from datetime import datetime, date, timedelta
from typing import Dict, List, Any, Optional
from ..models.weather_model import WeatherDatabase, WeatherForecast
import json

logger = logging.getLogger(__name__)

class HongKongWeatherService:
    """Service for fetching and managing Hong Kong weather data"""
    
    def __init__(self, database_url: str = None):
        self.db = WeatherDatabase(database_url)
        self.base_url = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php"
    
        
    def fetch_weather_data(self, data_type: str = "fnd") -> Dict[str, Any]:
        """Fetch weather data from Hong Kong Observatory API
        
        Args:
            data_type: Type of weather data to fetch
                - fnd: 9-day Weather Forecast
                - rhrread: Current Weather Report
                - flw: Local Weather Forecast
                - warningInfo: Weather Warning Information
                - warnsum: Weather Warning Summary
                - swt: Special Weather Tips
        """
        try:
            url = f"{self.base_url}?dataType={data_type}&lang=en"
            
            response = requests.get(url, timeout=30)
            response.raise_for_status()
            
            data = response.json()
            return data
            
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to fetch weather data: {e}")
            raise Exception(f"Weather API request failed: {str(e)}")
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse weather data JSON: {e}")
            raise Exception(f"Weather API response parsing failed: {str(e)}")
        except Exception as e:
            logger.error(f"Unexpected error fetching weather data: {e}")
            raise Exception(f"Weather data fetch failed: {str(e)}")
    
    
    def parse_weather_data(self, raw_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Parse raw weather API data into structured format"""
        try:
            forecasts = []
            
            # Extract forecast data from API response
            if 'weatherForecast' in raw_data:
                forecast_data = raw_data['weatherForecast']
                
                for day_data in forecast_data:
                    forecast_date = datetime.strptime(day_data['forecastDate'], '%Y%m%d').date()
                    
                    # Parse temperature data
                    temp_data = day_data.get('forecastMintemp', {}).get('value', 'N/A')
                    temp_min = float(temp_data) if temp_data != 'N/A' else None
                    
                    temp_data = day_data.get('forecastMaxtemp', {}).get('value', 'N/A')
                    temp_max = float(temp_data) if temp_data != 'N/A' else None
                    
                    temp_avg = None
                    if temp_min is not None and temp_max is not None:
                        temp_avg = (temp_min + temp_max) / 2
                    
                    # Parse weather condition
                    weather_condition = day_data.get('forecastDesc', 'Unknown')
                    
                    # Parse humidity (if available)
                    humidity_data = day_data.get('forecastMinrh', {}).get('value', 'N/A')
                    humidity_min = float(humidity_data) if humidity_data != 'N/A' else None
                    
                    humidity_data = day_data.get('forecastMaxrh', {}).get('value', 'N/A')
                    humidity_max = float(humidity_data) if humidity_data != 'N/A' else None
                    
                    humidity_avg = None
                    if humidity_min is not None and humidity_max is not None:
                        humidity_avg = (humidity_min + humidity_max) / 2
                    
                    # Parse wind data
                    wind_data = day_data.get('forecastWind', '')
                    wind_speed = None
                    wind_direction = None
                    if wind_data and wind_data != 'N/A':
                        # Extract wind speed and direction from string like "Force 4, East"
                        parts = wind_data.split(',')
                        if len(parts) >= 2:
                            wind_direction = parts[1].strip()
                            
                            # Convert Force to approximate km/h
                            force_match = parts[0].strip().split()
                            if len(force_match) >= 2 and force_match[0] == 'Force':
                                try:
                                    force = int(force_match[1])
                                    wind_speed = force * 5  # Approximate conversion
                                except ValueError:
                                    pass
                    
                    # Parse precipitation probability
                    precip_data = day_data.get('forecastPcp', 'N/A')
                    precipitation_probability = None
                    if precip_data != 'N/A':
                        try:
                            precipitation_probability = float(precip_data)
                        except ValueError:
                            pass
                    
                    # Create weather description
                    weather_description = f"{weather_condition}"
                    if temp_min is not None and temp_max is not None:
                        weather_description += f", {temp_min}°C - {temp_max}°C"
                    if humidity_avg is not None:
                        weather_description += f", Humidity: {humidity_avg:.0f}%"
                    if wind_speed is not None and wind_direction:
                        weather_description += f", Wind: {wind_speed}km/h {wind_direction}"
                    
                    forecast = {
                        'forecast_date': forecast_date,
                        'location': 'Hong Kong',
                        'temperature_min': temp_min,
                        'temperature_max': temp_max,
                        'temperature_avg': temp_avg,
                        'humidity_min': humidity_min,
                        'humidity_max': humidity_max,
                        'humidity_avg': humidity_avg,
                        'weather_condition': weather_condition,
                        'weather_description': weather_description,
                        'wind_speed': wind_speed,
                        'wind_direction': wind_direction,
                        'precipitation_probability': precipitation_probability,
                        'uv_index': None,  # Not available in this API
                        'visibility': None,  # Not available in this API
                        'pressure': None,  # Not available in this API
                        'raw_data': day_data
                    }
                    
                    forecasts.append(forecast)
            
            return forecasts
            
        except Exception as e:
            logger.error(f"Failed to parse weather data: {e}")
            raise Exception(f"Weather data parsing failed: {str(e)}")
    
    def update_weather_forecasts(self, force_update: bool = False) -> List[WeatherForecast]:
        """Fetch and update weather forecasts in database with smart caching"""
        try:
            # Check if we need to fetch new data
            if not force_update and self._should_skip_update():
                return self.get_week_forecast()
            
            # Fetch fresh data from API
            raw_data = self.fetch_weather_data("fnd")
            
            # Parse the data
            forecasts_data = self.parse_weather_data(raw_data)
            
            # Save to database
            saved_forecasts = []
            for forecast_data in forecasts_data:
                saved_forecast = self.db.save_weather_forecast(forecast_data)
                saved_forecasts.append(saved_forecast)
            
            return saved_forecasts
            
        except Exception as e:
            logger.error(f"Failed to update weather forecasts: {e}")
            raise e
    
    def _should_skip_update(self) -> bool:
        """Check if we should skip API update based on cache freshness"""
        try:
            # Check if we have recent data (within last 6 hours)
            today = date.today()
            latest_forecast = self.db.get_weather_forecast(today)
            
            if not latest_forecast or not latest_forecast.updated_at:
                return False
            
            # Check if data is less than 6 hours old
            time_since_update = datetime.now() - latest_forecast.updated_at.replace(tzinfo=None)
            if time_since_update.total_seconds() < 6 * 3600:  # 6 hours
                return True
            
            return False
            
        except Exception as e:
            logger.warning(f"Error checking cache freshness: {e}, will fetch from API")
            return False
    
    
    def get_weather_forecast(self, forecast_date: date, location: str = "Hong Kong") -> Optional[WeatherForecast]:
        """Get weather forecast for specific date"""
        return self.db.get_weather_forecast(forecast_date, location)
    
    def get_weather_forecasts(self, start_date: date, end_date: date, location: str = "Hong Kong") -> List[WeatherForecast]:
        """Get weather forecasts for date range"""
        return self.db.get_weather_forecasts(start_date, end_date, location)
    
    def get_current_weather(self, location: str = "Hong Kong") -> Optional[WeatherForecast]:
        """Get current weather (today's forecast)"""
        today = date.today()
        return self.get_weather_forecast(today, location)
    
    def get_week_forecast(self, location: str = "Hong Kong") -> List[WeatherForecast]:
        """Get 9-day weather forecast"""
        today = date.today()
        end_date = today + timedelta(days=8)  # 9 days total (0-8)
        return self.get_weather_forecasts(today, end_date, location)
    
    
    def get_weather_summary(self, location: str = "Hong Kong") -> str:
        """Get comprehensive weather summary including 9-day forecast for AI responses"""
        current_weather = self.get_current_weather(location)
        
        if not current_weather:
            try:
                self.update_weather_forecasts()
                current_weather = self.get_current_weather(location)
            except Exception as e:
                logger.warning(f"Failed to fetch weather data: {e}")
        
        if not current_weather:
            return f"Weather data not available for {location}"
        
        # Current weather
        temp_info = ""
        if current_weather.temperature_min is not None and current_weather.temperature_max is not None:
            temp_info = f"{current_weather.temperature_min}°C - {current_weather.temperature_max}°C"
        elif current_weather.temperature_avg is not None:
            temp_info = f"{current_weather.temperature_avg}°C"
        
        humidity_info = ""
        if current_weather.humidity_avg is not None:
            humidity_info = f", Humidity: {current_weather.humidity_avg:.0f}%"
        
        wind_info = ""
        if current_weather.wind_speed is not None and current_weather.wind_direction:
            wind_info = f", Wind: {current_weather.wind_speed}km/h {current_weather.wind_direction}"
        
        # Get today's date for display
        from datetime import date
        today = date.today()
        today_str = today.strftime("%A, %B %d")
        
        summary = f"🌤️ **TODAY'S WEATHER ({today_str}) in {location}:**\n"
        summary += f"• {current_weather.weather_condition}, {temp_info}{humidity_info}{wind_info}\n\n"
        
        # 9-day forecast
        try:
            forecast = self.get_week_forecast(location)
            if forecast:
                summary += f"📅 **9-DAY FORECAST:**\n"
                for i, day in enumerate(forecast[:9]):  # Ensure we get exactly 9 days
                    # Format date as "Tuesday, Sep 16" for better readability
                    date_str = day.forecast_date.strftime("%A, %b %d")
                    
                    # Add "Today" indicator for the first day
                    if i == 0:
                        date_str = f"{date_str} (Today)"
                    
                    temp_range = ""
                    if day.temperature_min is not None and day.temperature_max is not None:
                        temp_range = f"{day.temperature_min}°C-{day.temperature_max}°C"
                    elif day.temperature_avg is not None:
                        temp_range = f"{day.temperature_avg}°C"
                    
                    condition = day.weather_condition or "Unknown"
                    summary += f"• {date_str}: {condition}, {temp_range}\n"
        except Exception as e:
            logger.warning(f"Failed to get 9-day forecast: {e}")
            summary += "📅 9-day forecast not available\n"
        
        # Check for critical warnings
        warnings = self.get_critical_warnings()
        if warnings:
            summary += f"\n⚠️ **CRITICAL ALERTS:** {warnings}"
        
        return summary
    
    def get_critical_warnings(self) -> str:
        """Get critical weather warnings (typhoon, black rain, etc.)"""
        try:
            warnings_data = self.fetch_weather_data("warnsum")
            
            if 'warningSummary' in warnings_data:
                summary = warnings_data['warningSummary']
                alerts = []
                
                # Check for typhoon warning
                typhoon = summary.get('tclnfo', '').strip()
                if typhoon and typhoon != 'N/A':
                    alerts.append(f"🌪️ TYPHOON: {typhoon}")
                
                # Check for fire danger warning
                fire_danger = summary.get('fireDangerWarning', '').strip()
                if fire_danger and fire_danger != 'N/A':
                    alerts.append(f"🔥 FIRE DANGER: {fire_danger}")
                
                # Check for other warnings
                if 'warning' in warnings_data:
                    for warning in warnings_data['warning']:
                        warning_type = warning.get('type', '')
                        warning_level = warning.get('level', '')
                        warning_msg = warning.get('message', '')
                        
                        if warning_type and warning_msg:
                            if 'black rain' in warning_type.lower() or 'blackrain' in warning_type.lower():
                                alerts.append(f"🌧️ BLACK RAIN: {warning_msg}")
                            elif warning_level and warning_level != 'N/A':
                                alerts.append(f"⚠️ {warning_type.upper()}: {warning_msg}")
                
                if alerts:
                    return " | ".join(alerts)
            
            return ""
            
        except Exception as e:
            logger.warning(f"Failed to fetch critical warnings: {e}")
            return ""
    
    def cleanup_old_data(self, days_to_keep: int = 30):
        """Clean up old weather data"""
        self.db.cleanup_old_data(days_to_keep)
    
