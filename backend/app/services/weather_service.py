import requests
import logging
from datetime import datetime, date, timedelta
from typing import Dict, List, Any, Optional
from ..models.weather_model import WeatherDatabase, WeatherForecast, WeatherAICacheDB
from ..services.llm_service import LLMService
import hashlib
import json

logger = logging.getLogger(__name__)

class HongKongWeatherService:
    """Service for fetching and managing Hong Kong weather data"""
    
    def __init__(self, database_url: str = None):
        self.db = WeatherDatabase(database_url)
        # AI cache DB uses same engine
        self.ai_cache = WeatherAICacheDB(self.db.engine)
        self.llm_service = LLMService()
        self.base_url = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php"
    
        
    def fetch_weather_data(self, data_type: str = "fnd", lang:str="en") -> Dict[str, Any]:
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
            url = f"{self.base_url}?dataType={data_type}&lang={lang}"
            
            response = requests.get(url, timeout=30)
            response.raise_for_status()
            
            # Debug: Log response content type and first 200 chars
            logger.info(f"Weather API response content-type: {response.headers.get('content-type', 'unknown')}")
            logger.info(f"Weather API response length: {len(response.text)}")
            logger.info(f"Weather API response preview: {response.text[:200]}...")
            
            # Check if response is JSON
            content_type = response.headers.get('content-type', '').lower()
            if 'application/json' not in content_type:
                logger.warning(f"Unexpected content type: {content_type}")
                # Try to parse as JSON anyway
                
            data = response.json()
            
            # Validate that data is a dictionary
            if not isinstance(data, dict):
                logger.error(f"API returned non-dict data: {type(data)} - {str(data)[:200]}")
                raise Exception(f"Weather API returned invalid data type: {type(data)}")
                
            return data
            
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to fetch weather data: {e}")
            raise Exception(f"Weather API request failed: {str(e)}")
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse weather data JSON: {e}")
            logger.error(f"Response text: {response.text[:500]}")
            raise Exception(f"Weather API response parsing failed: {str(e)}")
        except Exception as e:
            logger.error(f"Unexpected error fetching weather data: {e}")
            raise Exception(f"Weather data fetch failed: {str(e)}")
    
    
    def parse_current_weather_data(self, raw_data: Dict[str, Any], location: str = "Hong Kong") -> Optional[WeatherForecast]:
        """Parse current weather data from rhrread API"""
        try:
            # Extract current weather information
            temperature_data = raw_data.get('temperature', {}).get('data', [])
            humidity_data = raw_data.get('humidity', {}).get('data', [])
            
            # Handle uvindex - it can be empty string or object with data
            uv_data = []
            uvindex_raw = raw_data.get('uvindex', '')
            if isinstance(uvindex_raw, dict) and 'data' in uvindex_raw:
                uv_data = uvindex_raw.get('data', [])
            elif isinstance(uvindex_raw, str) and uvindex_raw.strip():
                # If it's a string, try to parse it as a number
                try:
                    uv_value = float(uvindex_raw)
                    uv_data = [{'value': uv_value}]
                except (ValueError, TypeError):
                    uv_data = []
            
            icon_data = raw_data.get('icon', [])
            update_time = raw_data.get('updateTime', '')
            
            # Get average temperature from all locations
            if temperature_data:
                temps = [float(item['value']) for item in temperature_data if 'value' in item]
                avg_temp = sum(temps) / len(temps) if temps else 0
                min_temp = min(temps) if temps else avg_temp
                max_temp = max(temps) if temps else avg_temp
            else:
                avg_temp = min_temp = max_temp = 0
            
            # Get average humidity
            if humidity_data:
                humidities = [float(item['value']) for item in humidity_data if 'value' in item]
                avg_humidity = sum(humidities) / len(humidities) if humidities else 0
            else:
                avg_humidity = 0
            
            # Get UV index
            uv_index = 0
            if uv_data:
                uv_values = [float(item['value']) for item in uv_data if 'value' in item]
                uv_index = sum(uv_values) / len(uv_values) if uv_values else 0
            
            # Map weather icon to condition
            weather_condition = self.map_weather_icon_to_condition(icon_data[0] if icon_data else 0)
            
            # Create WeatherForecast object
            current_weather = WeatherForecast(
                forecast_date=date.today(),
                location=location,
                temperature_min=min_temp,
                temperature_max=max_temp,
                temperature_avg=avg_temp,
                humidity_avg=avg_humidity,
                weather_condition=weather_condition,
                weather_description=f"Current weather: {weather_condition}",
                wind_speed=0,  # Not available in current weather API
                wind_direction="Unknown",
                precipitation_probability=0,
                uv_index=int(uv_index),
                visibility=0,
                pressure=0,
                raw_data=raw_data,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            
            return current_weather
            
        except Exception as e:
            logger.error(f"Failed to parse current weather data: {e}")
            return None

    def map_weather_icon_to_condition(self, icon_code: int) -> str:
        """Map Hong Kong Observatory weather icon code to condition"""
        icon_mapping = {
            50: "Sunny",
            51: "Sunny",
            52: "Sunny",
            53: "Partly Cloudy",
            54: "Partly Cloudy", 
            55: "Partly Cloudy",
            56: "Partly Cloudy",
            57: "Partly Cloudy",
            58: "Partly Cloudy",
            59: "Partly Cloudy",
            60: "Partly Cloudy",
            61: "Partly Cloudy",
            62: "Cloudy",
            63: "Cloudy",
            64: "Cloudy",
            65: "Cloudy",
            66: "Cloudy",
            67: "Cloudy",
            68: "Cloudy",
            69: "Cloudy",
            70: "Cloudy",
            71: "Cloudy",
            72: "Cloudy",
            73: "Cloudy",
            74: "Cloudy",
            75: "Cloudy",
            76: "Cloudy",
            77: "Cloudy",
            78: "Cloudy",
            79: "Cloudy",
            80: "Cloudy",
            81: "Cloudy",
            82: "Cloudy",
            83: "Cloudy",
            84: "Cloudy",
            85: "Cloudy",
            86: "Cloudy",
            87: "Cloudy",
            88: "Cloudy",
            89: "Cloudy",
            90: "Sunny",
            91: "Sunny",
            92: "Sunny",
            93: "Sunny",
            94: "Sunny",
            95: "Sunny",
            96: "Sunny",
            97: "Sunny",
            98: "Sunny",
            99: "Sunny"
        }
        return icon_mapping.get(icon_code, "Unknown")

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
                    weather_condition = day_data.get('forecastWeather', 'Unknown')
                    # Truncate to fit database column (100 chars max)
                    if len(weather_condition) > 100:
                        weather_condition = weather_condition[:97] + '...'
                    logger.info(f"Weather condition for {forecast_date}: {weather_condition}")
                    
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
                        # Extract wind speed and direction from string like "East force 4, occasionally force 5"
                        # Look for "force X" pattern
                        import re
                        force_match = re.search(r'force\s+(\d+)', wind_data.lower())
                        if force_match:
                            try:
                                force = int(force_match.group(1))
                                wind_speed = force * 5  # Approximate conversion: Force 1 = 5 km/h
                            except ValueError:
                                pass
                        
                        # Extract direction (usually at the beginning)
                        direction_match = re.search(r'^([A-Za-z\s]+?)(?:\s+force|\s+to|\s+occasionally)', wind_data)
                        if direction_match:
                            wind_direction = direction_match.group(1).strip()
                        
                        logger.info(f"Wind data for {forecast_date}: '{wind_data}' -> speed: {wind_speed}, direction: {wind_direction}")
                    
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
    
    def update_weather_forecasts(self, force_update: bool = False, lang: str = "en") -> List[WeatherForecast]:
        """Fetch and update weather forecasts in database with smart caching"""
        try:
            # Check if we need to fetch new data
            if not force_update and self._should_skip_update():
                return self.get_week_forecast()
            
            # Fetch fresh data from API
            raw_data = self.fetch_weather_data("fnd", lang)
            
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
    
    def get_current_weather(self, location: str = "Hong Kong", lang: str = "en") -> Optional[WeatherForecast]:
        """Get current weather with smart caching"""
        try:
            # First, try to get recent data from database (within last 30 minutes)
            recent_weather = self.db.get_recent_current_weather(location, minutes=30)
            
            if recent_weather:
                logger.info(f"Using cached current weather data from {recent_weather.created_at}")
                return recent_weather
            
            # If no recent data, try to fetch from API
            logger.info("Fetching fresh current weather data from API")
            try:
                raw_data = self.fetch_weather_data("rhrread", lang)
                
                # Parse current weather data
                current_weather = self.parse_current_weather_data(raw_data, location)
                
                if current_weather:
                    # Store in database for caching
                    self.db.save_current_weather(current_weather)
                    logger.info("Current weather data cached in database")
                    return current_weather
                else:
                    logger.warning("Failed to parse current weather data from API")
                    
            except Exception as api_error:
                logger.error(f"API fetch failed: {api_error}")
            
            # Fallback 1: Try to get any weather data from today (even if older)
            logger.info("Trying fallback: getting today's weather data from database")
            today_weather = self.db.get_weather_forecast(date.today(), location)
            if today_weather:
                logger.info("Using today's weather data as fallback")
                return today_weather
            
            # Fallback 2: Try to get forecast data for today
            logger.info("Trying fallback: getting today's forecast data")
            today = date.today()
            forecast_weather = self.get_weather_forecast(today, location)
            if forecast_weather:
                logger.info("Using today's forecast data as fallback")
                return forecast_weather
            
            logger.error("All weather data sources failed")
            return None
            
        except Exception as e:
            logger.error(f"Failed to get current weather: {e}")
            return None
    
    def get_week_forecast(self, location: str = "Hong Kong") -> List[WeatherForecast]:
        """Get 9-day weather forecast"""
        today = date.today()
        end_date = today + timedelta(days=8)  # 9 days total (0-8)
        return self.get_weather_forecasts(today, end_date, location)
    
    def get_weather_for_date(self, target_date: date, location: str = "Hong Kong", lang: str = "en") -> Optional[WeatherForecast]:
        """Get weather for a specific date"""
        try:
            # If it's today, use current weather API
            if target_date == date.today():
                logger.info(f"Getting current weather for today: {target_date}")
                current_weather = self.get_current_weather(location, lang)
                if current_weather:
                    # Convert WeatherForecast object to dictionary
                    weather_dict = {
                        'forecast_date': target_date,
                        'location': location,
                        'temperature_min': current_weather.temperature_min,
                        'temperature_max': current_weather.temperature_max,
                        'temperature_avg': current_weather.temperature_avg,
                        'humidity_min': current_weather.humidity_min,
                        'humidity_max': current_weather.humidity_max,
                        'humidity_avg': current_weather.humidity_avg,
                        'weather_condition': current_weather.weather_condition,
                        'weather_description': current_weather.weather_description,
                        'wind_speed': current_weather.wind_speed,
                        'wind_direction': current_weather.wind_direction,
                        'precipitation_probability': current_weather.precipitation_probability,
                        'uv_index': current_weather.uv_index,
                        'visibility': current_weather.visibility,
                        'pressure': current_weather.pressure,
                        'raw_data': {},
                        'created_at': current_weather.created_at,
                        'updated_at': current_weather.updated_at
                    }
                    return weather_dict
                else:
                    logger.warning(f"No current weather data available for {target_date}")
                    return None
            
            # For future dates, use forecast API
            logger.info(f"Fetching fresh forecast data for {target_date}")
            raw_data = self.fetch_weather_data("fnd", lang)
            
            # Parse forecast data and find the target date
            forecasts = self.parse_weather_data(raw_data)
            
            # Find the forecast for the target date
            for forecast in forecasts:
                if forecast['forecast_date'] == target_date:
                    # Estimate UV based on weather condition for future dates
                    weather_condition = forecast.get('weather_condition', '').lower()
                    if 'sunny' in weather_condition or 'fine' in weather_condition:
                        forecast['uv_index'] = 8
                    elif 'cloudy' in weather_condition or 'overcast' in weather_condition:
                        forecast['uv_index'] = 3
                    else:
                        forecast['uv_index'] = 5
                    
                    # Save to database for caching
                    self.db.save_weather_forecast(forecast)
                    return forecast
            
            logger.warning(f"No weather data found for {target_date}")
            return None
            
        except Exception as e:
            logger.error(f"Failed to get weather for date {target_date}: {e}")
            return None
    
    
    def get_weather_summary(self, location: str = "Hong Kong", lang: str = "en") -> str:
        """Get comprehensive weather summary including 9-day forecast for AI responses"""
        current_weather = self.get_current_weather(location, lang)
        
        if not current_weather:
            try:
                self.update_weather_forecasts(lang=lang)
                current_weather = self.get_current_weather(location, lang)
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
        warnings = self.get_critical_warnings(lang=lang)
        if warnings:
            summary += f"\n⚠️ **CRITICAL ALERTS:** {warnings}"
        
        return summary
    
    def get_critical_warnings(self, lang: str = "en") -> str:
        """Get critical weather warnings (typhoon, black rain, etc.)"""
        try:
            warnings_data = self.fetch_weather_data("warnsum", lang)
            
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
    
    def get_weather_warnings(self, lang: str = "en") -> Dict[str, Any]:
        """Get current weather warnings from Hong Kong Observatory API"""
        try:
            # Fetch warning summary data
            warnsum_data = self.fetch_weather_data("warnsum", lang)
            
            # Fetch detailed warning information
            warning_data = self.fetch_weather_data("warningInfo", lang)
            
            # Parse warnings
            warnings = self.parse_weather_warnings(warnsum_data, warning_data)
            
            return warnings
            
        except Exception as e:
            logger.error(f"Failed to get weather warnings: {e}")
            return {
                "warnings": [],
                "has_warnings": False,
                "location": "Hong Kong",
                "error": str(e)
            }
    
    def get_two_hour_rainfall_forecast(self, lang: str = "en") -> Dict[str, Any]:
        """Best-effort 2-hour rainfall outlook using available HKO datasets.

        The HKO Weather Information API (weather.php) does not expose a direct
        "2-hour rainfall forecast" dataset in the documentation
        (see HKO Open Data API: https://www.hko.gov.hk/en/weatherAPI/doc/files/HKO_Open_Data_API_Documentation.pdf).

        This method returns:
        - recent_past_hour: latest observed rainfall by station from rhrread
        - psr_today: Probability of Significant Rain indicator from today's fnd entry

        It does NOT return a numeric 2-hour forecast amount, since that dataset is
        not available in the documented API. If your deployment has a separate nowcast
        endpoint, we can wire it in here.
        """
        try:
            # 1) Recent observed rainfall (past hour) from rhrread
            rhr = self.fetch_weather_data("rhrread", lang)
            observed_items: List[Dict[str, Any]] = []
            obs_time: Optional[str] = None

            rainfall_section = rhr.get("rainfall", {}) if isinstance(rhr, dict) else {}
            if isinstance(rainfall_section, dict):
                obs_time = rainfall_section.get("recordTime") or rainfall_section.get("record_time")
                data_list = rainfall_section.get("data") or []
                if isinstance(data_list, list):
                    for item in data_list:
                        try:
                            station = item.get("place") or item.get("station") or item.get("automaticWeatherStation")
                            value = item.get("max") or item.get("min") or item.get("value") or item.get("rainfall")
                            unit = item.get("unit") or "mm"
                            if value is None:
                                continue
                            observed_items.append({
                                "station": station,
                                "amount_mm": float(value),
                                "unit": unit,
                            })
                        except Exception:
                            continue

            # 2) Today's PSR (Probability of Significant Rain) from 9-day forecast
            psr_today: Optional[str] = None
            try:
                fnd = self.fetch_weather_data("fnd", lang)
                if isinstance(fnd, dict) and isinstance(fnd.get("weatherForecast"), list):
                    from datetime import date
                    today_str = date.today().strftime("%Y%m%d")
                    for d in fnd["weatherForecast"]:
                        if d.get("forecastDate") == today_str:
                            psr_today = (d.get("PSR") or "").strip() or None
                            break
            except Exception as _:
                pass

            # Summary
            amounts = [o["amount_mm"] for o in observed_items if isinstance(o.get("amount_mm"), (int, float))]
            summary = {
                "observations_count": len(observed_items),
                "max_recent_hour_mm": max(amounts) if amounts else 0.0,
                "avg_recent_hour_mm": (sum(amounts) / len(amounts)) if amounts else 0.0,
                "observed_record_time": obs_time,
                "psr_today": psr_today,  # One of: High / Medium High / Medium / Medium Low / Low
            }

            return {
                "summary": summary,
                "recent_past_hour": observed_items,
                "raw": {
                    "rhrread": rhr,
                    "fnd": fnd if 'fnd' in locals() else None,
                },
                "note": "Numeric 2-hour rainfall forecast is not available in HKO weather.php. Provided recent hour observations and PSR indicator for today.",
            }
        except Exception as e:
            logger.error(f"Failed to compile 2-hour rainfall outlook: {e}")
            return {
                "summary": {
                    "observations_count": 0,
                    "max_recent_hour_mm": 0.0,
                    "avg_recent_hour_mm": 0.0,
                    "observed_record_time": None,
                    "psr_today": None,
                },
                "recent_past_hour": [],
                "raw": {},
                "error": str(e),
            }

    def parse_weather_warnings(self, warnsum_data: Dict[str, Any], warning_data: Dict[str, Any]) -> Dict[str, Any]:
        """Parse weather warnings from API data"""
        try:
            warnings = []
            
            # Process warning summary
            if warnsum_data:
                for warning_code, warning_info in warnsum_data.items():
                    if isinstance(warning_info, dict) and 'name' in warning_info:
                        warning = {
                            "code": warning_code,
                            "name": warning_info.get('name', 'Unknown Warning'),
                            "type": warning_info.get('type', 'Unknown'),
                            "action": warning_info.get('actionCode', 'Unknown'),
                            "issue_time": warning_info.get('issueTime', ''),
                            "update_time": warning_info.get('updateTime', ''),
                            "expire_time": warning_info.get('expireTime', ''),
                            "status": "active" if warning_info.get('actionCode') in ['ISSUE', 'EXTEND'] else "cancelled"
                        }
                        warnings.append(warning)
            
            # Process detailed warning information
            if 'details' in warning_data:
                for detail in warning_data['details']:
                    warning_code = detail.get('warningStatementCode', '')
                    contents = detail.get('contents', [])
                    
                    # Find matching warning in our list
                    for warning in warnings:
                        if warning['code'] == warning_code:
                            warning['details'] = contents
                            warning['subtype'] = detail.get('subtype', '')
                            break
                    else:
                        # Create new warning if not in summary
                        warning = {
                            "code": warning_code,
                            "name": f"Weather Warning {warning_code}",
                            "type": "Unknown",
                            "action": "Unknown",
                            "issue_time": detail.get('updateTime', ''),
                            "update_time": detail.get('updateTime', ''),
                            "expire_time": '',
                            "status": "active",
                            "details": contents,
                            "subtype": detail.get('subtype', '')
                        }
                        warnings.append(warning)
            
            return {
                "warnings": warnings,
                "has_warnings": len(warnings) > 0,
                "location": "Hong Kong",
                "total_warnings": len(warnings),
                "active_warnings": len([w for w in warnings if w.get('status') == 'active'])
            }
            
        except Exception as e:
            logger.error(f"Failed to parse weather warnings: {e}")
            return {
                "warnings": [],
                "has_warnings": False,
                "location": "Hong Kong",
                "error": str(e)
            }
    

    def cleanup_old_data(self, days_to_keep: int = 30):
        """Clean up old weather data"""
        self.db.cleanup_old_data(days_to_keep)

    def _hash_insights_key(self, current_weather: WeatherForecast, warnings: Dict[str, Any], lang: str) -> str:
        payload = {
            "lang": lang,
            "weather": {
                "temperature": current_weather.temperature_avg or current_weather.temperature_max or 0,
                "condition": current_weather.weather_condition,
                "humidity": current_weather.humidity_avg,
                "wind_speed": current_weather.wind_speed,
                "uv_index": current_weather.uv_index,
            },
            "warnings": [
                {
                    "title": (w.get("name") or w.get("type") or ""),
                    "details": w.get("details") or []
                }
                for w in (warnings.get("warnings") or [])
            ]
        }
        m = hashlib.sha256()
        m.update(json.dumps(payload, ensure_ascii=False, sort_keys=True).encode("utf-8"))
        return m.hexdigest()

    def get_ai_insights(self, lang: str = "tc") -> Dict[str, Any]:
        """Return cached AI insights for warnings + strategies; generate and cache if stale/missing."""
        # Gather inputs
        current = self.get_current_weather("Hong Kong", lang) or self.get_weather_forecast(date.today())
        warnings = self.get_weather_warnings(lang=lang)
        if not current:
            raise Exception("No current weather available")

        cache_key = self._hash_insights_key(current, warnings or {}, lang)
        cached = self.ai_cache.get_by_key(cache_key)
        
        # Check if cache is still fresh (within 12 hours - twice daily)
        if cached and cached.updated_at:
            from datetime import datetime, timedelta
            cache_age = datetime.now(cached.updated_at.tzinfo) - cached.updated_at
            if cache_age < timedelta(hours=12):
                return {
                    "warning_summaries": cached.warning_summaries or [],
                    "strategies": cached.strategies or [],
                    "source": "cache",
                    "updated_at": (cached.updated_at.isoformat() if cached.updated_at else None)
                }
            else:
                logger.info(f"Cache expired (age: {cache_age}), regenerating insights")

        # Prepare prompt for per-warning summaries
        warning_summaries: List[str] = []
        llm = self.llm_service.get_llm("qwen/qwen-plus-2025-07-28", temperature=0.3)

        for w in (warnings.get("warnings") or []):
            details = w.get("details") or []
            if not details:
                warning_summaries.append(w.get("name") or w.get("type") or "Weather warning")
                continue
            prompt = (
                "只根據以下天氣警告的 details 陣列內容，用一句簡單中文總結重點，著重實際影響與行動建議：\n" +
                "\n".join([str(d) for d in details if isinstance(d, str) and d.strip()])
            )
            try:
                resp = llm.invoke(prompt)
                text = getattr(resp, "content", None) or str(resp)
                warning_summaries.append(text.strip())
            except Exception:
                warning_summaries.append("（摘要失敗）")

        # Strategies prompt (expects strict JSON)
        weather_context = f"溫度: {current.temperature_avg or current.temperature_max or 0}°C, 狀況: {current.weather_condition}, 濕度: {current.humidity_avg}%, 風速: {current.wind_speed}km/h, UV: {current.uv_index}"
        warnings_context = "\n\n".join([
            f"#{i+1} {(w.get('name') or w.get('type') or '')}\n" + "\n".join([str(d) for d in (w.get('details') or []) if isinstance(d, str)])
            for i, w in enumerate(warnings.get("warnings") or [])
        ])
        
        # Always generate strategies based on current weather, with or without warnings
        if warnings_context.strip():
            strategies_prompt = (
                "根據以下「天氣現況」與「天氣警告詳情」，提供最多3項「風險策略」，輸出必須是純 JSON（不要加入任何解說文字），格式如下：\n"+
                '{"strategies": [{"title":"...","description":"...","emoji":"..."},{"title":"...","description":"...","emoji":"..."},{"title":"...","description":"...","emoji":"..."}]}' +
                f"\n\n請用繁體中文\n\n天氣現況：\n{weather_context}\n\n天氣警告詳情：\n{warnings_context}"
            )
        else:
            strategies_prompt = (
                "根據以下「天氣現況」，提供最多3項「生活建議」，輸出必須是純 JSON（不要加入任何解說文字），格式如下：\n"+
                '{"strategies": [{"title":"...","description":"...","emoji":"..."},{"title":"...","description":"...","emoji":"..."},{"title":"...","description":"...","emoji":"..."}]}' +
                f"\n\n請用繁體中文建議內容可包括：防曬、穿著、戶外活動、健康提醒等。\n\n天氣現況：\n{weather_context}"
            )
        
        strategies: List[Dict[str, Any]] = []
        try:
            resp = llm.invoke(strategies_prompt)
            text = getattr(resp, "content", None) or str(resp)
            data = json.loads(text)
            if isinstance(data, dict) and isinstance(data.get("strategies"), list):
                for s in data["strategies"][:3]:
                    strategies.append({
                        "title": str(s.get("title", "策略")),
                        "description": str(s.get("description", "")),
                        "emoji": (str(s.get("emoji")) if s.get("emoji") else None)
                    })
        except Exception:
            # Fallback: generate simple strategies based on weather conditions
            fallback_strategies = self._generate_fallback_strategies(current)
            strategies.extend(fallback_strategies)

        # Upsert cache
        record = self.ai_cache.upsert(cache_key, {
            "location": "Hong Kong",
            "lang": lang,
            "warning_summaries": warning_summaries,
            "strategies": strategies,
            "source_payload": {
                "weather": weather_context,
                "warnings_count": len(warnings.get("warnings") or [])
            }
        })

        return {
            "warning_summaries": record.warning_summaries or warning_summaries,
            "strategies": record.strategies or strategies,
            "source": "fresh",
            "updated_at": (record.updated_at.isoformat() if record.updated_at else None)
        }

    def _generate_fallback_strategies(self, current_weather: WeatherForecast) -> List[Dict[str, Any]]:
        """Generate simple fallback strategies based on current weather conditions"""
        strategies = []
        temp = current_weather.temperature_avg or current_weather.temperature_max or 0
        condition = (current_weather.weather_condition or "").lower()
        humidity = current_weather.humidity_avg or 0
        uv_index = current_weather.uv_index or 0
        wind_speed = current_weather.wind_speed or 0
        
        # Temperature-based strategies
        if temp >= 30:
            strategies.append({
                "title": "高溫防護",
                "description": "氣溫較高，建議穿著輕便透氣衣物，多補充水分，避免長時間戶外活動。",
                "emoji": "🌡️"
            })
        elif temp <= 15:
            strategies.append({
                "title": "保暖提醒",
                "description": "氣溫較低，建議穿著保暖衣物，注意手腳保暖，避免著涼。",
                "emoji": "🧥"
            })
        
        # UV index strategies
        if uv_index >= 6:
            strategies.append({
                "title": "防曬措施",
                "description": f"紫外線指數{uv_index}，外出請塗抹防曬霜，佩戴太陽眼鏡與遮陽帽。",
                "emoji": "☀️"
            })
        
        # Weather condition strategies
        if "rain" in condition or "shower" in condition:
            strategies.append({
                "title": "雨天準備",
                "description": "可能有降雨，建議攜帶雨具，選擇有蓋行人通道路線。",
                "emoji": "🌧️"
            })
        elif "cloudy" in condition or "overcast" in condition:
            strategies.append({
                "title": "陰天活動",
                "description": "多雲天氣，適合戶外活動，但請注意天氣變化。",
                "emoji": "☁️"
            })
        elif "sunny" in condition or "clear" in condition:
            strategies.append({
                "title": "晴天建議",
                "description": "天氣晴朗，適合戶外活動，但請注意防曬和補充水分。",
                "emoji": "☀️"
            })
        
        # Wind strategies
        if wind_speed >= 20:
            strategies.append({
                "title": "強風注意",
                "description": "風勢較強，外出請注意安全，避免在空曠地方停留。",
                "emoji": "💨"
            })
        
        # Humidity strategies
        if humidity >= 80:
            strategies.append({
                "title": "濕度提醒",
                "description": "濕度較高，建議穿著透氣衣物，注意室內通風。",
                "emoji": "💧"
            })
        
        # Ensure we have at least 3 strategies
        while len(strategies) < 3:
            strategies.append({
                "title": "一般建議",
                "description": "請根據個人情況調整活動安排，注意身體狀況。",
                "emoji": "💡"
            })
        
        return strategies[:3]



    
