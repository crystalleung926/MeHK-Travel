#!/usr/bin/env python3
"""
Manual weather update script
Run this to update weather data immediately

Alternative: Use the API endpoint instead:
POST http://localhost:5001/api/v1/weather/update

This script is useful for:
- Development and debugging
- Manual operations outside Docker
- Troubleshooting weather service issues
"""

import os
import sys
from pathlib import Path

# Add the app directory to Python path (go up one level from scripts/)
sys.path.append(str(Path(__file__).parent.parent / "app"))

from app.services.weather_service import HongKongWeatherService

def main():
    """Update weather data manually"""
    print("🌤️  Updating Hong Kong weather data...")
    print("💡 Note: You can also use the API endpoint: POST http://localhost:5001/api/v1/weather/update")
    print()
    
    try:
        weather_service = HongKongWeatherService()
        forecasts = weather_service.update_weather_forecasts()
        
        print(f"✅ Successfully updated {len(forecasts)} weather forecasts")
        
        # Show current weather
        current_weather = weather_service.get_current_weather()
        if current_weather:
            print(f"📊 Current weather: {weather_service.get_weather_summary()}")
        
        # Show 9-day forecast
        week_forecast = weather_service.get_week_forecast()
        print(f"📅 9-day forecast available: {len(week_forecast)} days")
        
        print()
        print("🎯 Weather data is now available via API endpoints:")
        print("   GET  http://localhost:5001/api/v1/weather/current")
        print("   GET  http://localhost:5001/api/v1/weather/forecast")
        print("   GET  http://localhost:5001/api/v1/weather/scheduler/status")
        
    except Exception as e:
        print(f"❌ Weather update failed: {e}")
        print("💡 Make sure the database is running and accessible")
        sys.exit(1)

if __name__ == "__main__":
    main()
