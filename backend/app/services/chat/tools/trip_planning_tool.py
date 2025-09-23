from langchain_core.tools import tool
from typing import Dict, Any, List, Optional
import logging
import json
from datetime import datetime, date, timedelta
import requests

logger = logging.getLogger(__name__)

# Hong Kong popular attractions with coordinates
HK_ATTRACTIONS = {
    "香港海洋公園": {"lat": 22.2489, "lng": 114.1744, "type": "entertainment"},
    "香港迪士尼樂園": {"lat": 22.3120, "lng": 114.0410, "type": "entertainment"},
    "太平山頂": {"lat": 22.2711, "lng": 114.1493, "type": "sightseeing"},
    "維多利亞港": {"lat": 22.2855, "lng": 114.1577, "type": "sightseeing"},
    "中環": {"lat": 22.2813, "lng": 114.1553, "type": "shopping"},
    "銅鑼灣": {"lat": 22.2783, "lng": 114.1827, "type": "shopping"},
    "尖沙咀": {"lat": 22.2974, "lng": 114.1720, "type": "shopping"},
    "旺角": {"lat": 22.3193, "lng": 114.1694, "type": "shopping"},
    "香港歷史博物館": {"lat": 22.3019, "lng": 114.1806, "type": "cultural"},
    "香港藝術館": {"lat": 22.2950, "lng": 114.1720, "type": "cultural"},
    "天星小輪": {"lat": 22.2855, "lng": 114.1577, "type": "transport"},
    "香港公園": {"lat": 22.2750, "lng": 114.1600, "type": "nature"},
    "南丫島": {"lat": 22.2300, "lng": 114.1200, "type": "nature"},
    "長洲": {"lat": 22.2100, "lng": 114.0300, "type": "nature"},
    "廟街夜市": {"lat": 22.3047, "lng": 114.1700, "type": "food"},
    "蘭桂坊": {"lat": 22.2813, "lng": 114.1553, "type": "nightlife"},
    "香港大學": {"lat": 22.2833, "lng": 114.1333, "type": "educational"},
    "黃大仙祠": {"lat": 22.3400, "lng": 114.1900, "type": "cultural"},
    "香港科學館": {"lat": 22.3019, "lng": 114.1806, "type": "educational"},
    "香港太空館": {"lat": 22.2950, "lng": 114.1720, "type": "educational"},
    # Kwun Tong specific attractions
    "觀塘工業區": {"lat": 22.3120, "lng": 114.2250, "type": "cultural"},
    "觀塘海濱長廊": {"lat": 22.3100, "lng": 114.2300, "type": "nature"},
    "觀塘市場": {"lat": 22.3120, "lng": 114.2250, "type": "food"},
    "APiTA 觀塘": {"lat": 22.3120, "lng": 114.2250, "type": "shopping"},
    "觀塘體育館": {"lat": 22.3120, "lng": 114.2250, "type": "sports"},
    "觀塘碼頭": {"lat": 22.3100, "lng": 114.2300, "type": "transport"},
    "觀塘公園": {"lat": 22.3120, "lng": 114.2250, "type": "nature"},
    "觀塘文化中心": {"lat": 22.3120, "lng": 114.2250, "type": "cultural"},
    "觀塘街市": {"lat": 22.3120, "lng": 114.2250, "type": "food"},
    "觀塘廣場": {"lat": 22.3120, "lng": 114.2250, "type": "shopping"}
}

def get_district_activities_from_apis(district: str, interests: List[str], budget_level: str) -> Dict[str, List[Dict]]:
    """Get real activities from various APIs for any Hong Kong district
    
    This function should integrate with real data sources to get current activities,
    events, and venues in any Hong Kong district.
    
    Args:
        district: Hong Kong district name (e.g., "Kwun Tong", "Central", "Tsim Sha Tsui")
        interests: List of user interests
        budget_level: Budget level for filtering
    
    Returns:
        Dictionary of activities categorized by interest type
    """
    # TODO: Implement real API integrations
    # This is a placeholder that should be replaced with actual API calls
    
    # Example integrations that should be implemented:
    # 1. Google Places API - search for venues in the specified district
    # 2. Event APIs - get current events and exhibitions in the district
    # 3. Tourism APIs - get official tourist attractions for the district
    # 4. Local business APIs - get restaurants, shops, etc. in the district
    # 5. Weather API - get weather-appropriate activities
    # 6. Hong Kong Tourism Board API - get district-specific attractions
    # 7. MTR API - get transportation-accessible venues
    
    logger.info(f"TODO: Implement real API calls for {district} district activities")
    return {}

def get_weather_for_date(target_date: str) -> Dict[str, Any]:
    """Get weather information for a specific date"""
    try:
        # Use the existing weather API
        response = requests.get(f"http://localhost:5000/api/v1/weather/date/{target_date}?location=Hong Kong")
        if response.status_code == 200:
            data = response.json()
            weather = data.get('data', {}) if data.get('success') else data
            return {
                "temperature": weather.get('temperature', 25),
                "condition": weather.get('condition', 'Partly Cloudy'),
                "humidity": weather.get('humidity', 70),
                "wind_speed": weather.get('wind_speed', 10),
                "uv_index": weather.get('uv_index', 5)
            }
    except Exception as e:
        logger.warning(f"Could not fetch weather for {target_date}: {e}")
    
    # Default weather data
    return {
        "temperature": 25,
        "condition": "Partly Cloudy",
        "humidity": 70,
        "wind_speed": 10,
        "uv_index": 5
    }

def suggest_activities_by_weather(weather_data: Dict[str, Any], day_number: int, district: str = "Hong Kong") -> List[Dict[str, Any]]:
    """Suggest activities based on weather conditions using real data sources
    
    This function should integrate with real APIs to get weather-appropriate activities
    for any Hong Kong district.
    
    Args:
        weather_data: Current weather information
        day_number: Day of the trip (for activity variety)
        district: Hong Kong district to focus on
    
    Returns:
        List of suggested activities based on weather conditions
    """
    temperature = weather_data.get('temperature', 25)
    condition = weather_data.get('condition', '').lower()
    uv_index = weather_data.get('uv_index', 5)
    
    # TODO: Replace with real API calls to get weather-appropriate activities
    # This should integrate with:
    # 1. Google Places API - filter venues by indoor/outdoor type
    # 2. Weather API - get real-time weather recommendations
    # 3. Tourism APIs - get weather-appropriate attractions
    # 4. Local business APIs - get indoor/outdoor venues
    
    logger.info(f"TODO: Implement real weather-based activity suggestions for {district}")
    
    # Example data - should be replaced with real API calls
    example_activities = []
    
    # Indoor activities for bad weather
    if 'rain' in condition or temperature < 20 or uv_index > 8:
        indoor_examples = [
            {"name": f"{district} 博物館", "type": "cultural", "duration": "2-3 hours"},
            {"name": f"{district} 購物中心", "type": "shopping", "duration": "3-4 hours"},
            {"name": f"{district} 室內活動", "type": "entertainment", "duration": "2-3 hours"}
        ]
        example_activities.extend(indoor_examples[:2])
    
    # Outdoor activities for good weather
    if 'clear' in condition or 'sunny' in condition or temperature > 20:
        outdoor_examples = [
            {"name": f"{district} 公園", "type": "nature", "duration": "1-2 hours"},
            {"name": f"{district} 海濱", "type": "sightseeing", "duration": "1-2 hours"},
            {"name": f"{district} 戶外景點", "type": "sightseeing", "duration": "2-3 hours"}
        ]
        example_activities.extend(outdoor_examples[:2])
    
    # Weather-independent activities
    if day_number <= 2:
        general_examples = [
            {"name": f"{district} 綜合體驗", "type": "general", "duration": "3-4 hours"}
        ]
        example_activities.extend(general_examples[:1])
    
    logger.warning("Using example weather-based activities - should be replaced with real API calls")
    return example_activities

@tool
def create_multi_day_trip_plan(
    start_date: str,
    num_days: int = 3,
    interests: str = "general",
    budget_level: str = "medium",
    district: str = "Hong Kong"
) -> str:
    """Create a comprehensive multi-day trip plan for Hong Kong with weather considerations and coordinates
    
    This tool creates a complete itinerary with multiple events per day, considering weather conditions
    and providing coordinates for map integration.
    
    Args:
        start_date: Start date of the trip in YYYY-MM-DD format (required)
        num_days: Number of days for the trip (default: 3, max: 7)
        interests: Type of interests (e.g., "cultural", "shopping", "nature", "entertainment", "general")
        budget_level: Budget level ("low", "medium", "high")
        district: Hong Kong district to focus on (default: "Hong Kong" for city-wide)
    
    Returns:
        JSON string containing the complete trip plan with events, coordinates, and weather info
    """
    logger.info(f"🗺️ Creating {num_days}-day trip plan starting {start_date}")
    
    try:
        # Validate inputs
        if not start_date:
            return json.dumps({
                "success": False,
                "error": "Start date is required",
                "message": "Please provide a start date in YYYY-MM-DD format"
            }, ensure_ascii=False, indent=2)
        
        # Parse start date
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
        except ValueError:
            return json.dumps({
                "success": False,
                "error": "Invalid date format",
                "message": "Please provide start date in YYYY-MM-DD format"
            }, ensure_ascii=False, indent=2)
        
        # Limit to 7 days max
        num_days = min(max(num_days, 1), 7)
        
        # Create trip plan
        trip_plan = {
            "success": True,
            "plan_type": "multi_day_trip",
            "trip_info": {
                "start_date": start_date,
                "num_days": num_days,
                "interests": interests,
                "budget_level": budget_level,
                "location": "Hong Kong"
            },
            "days": []
        }
        
        # Generate plan for each day
        for day_num in range(1, num_days + 1):
            current_date = start_dt + timedelta(days=day_num - 1)
            date_str = current_date.strftime("%Y-%m-%d")
            
            # Get weather for this day
            weather_data = get_weather_for_date(date_str)
            
            # Suggest activities based on weather and interests
            suggested_activities = suggest_activities_by_weather(weather_data, day_num, district)
            
            # Create events for this day
            day_events = []
            current_time = 9  # Start at 9 AM
            
            for i, activity in enumerate(suggested_activities[:3]):  # Max 3 activities per day
                # Get coordinates for the activity
                attraction_info = HK_ATTRACTIONS.get(activity["name"], {})
                coordinates = {
                    "lat": attraction_info.get("lat", 22.2855),  # Default to Victoria Harbour
                    "lng": attraction_info.get("lng", 114.1577)
                }
                
                # Calculate time slots
                duration_hours = int(activity["duration"].split("-")[0].split()[0])
                start_time = f"{current_time:02d}:00"
                end_time = f"{current_time + duration_hours:02d}:00"
                
                # Create event
                event = {
                    "event_name": activity["name"],
                    "event_type": attraction_info.get("type", activity["type"]),
                    "date_start": date_str,
                    "time_start": start_time,
                    "time_end": end_time,
                    "location": activity["name"],
                    "price": 0 if activity["type"] in ["nature", "transport"] else 100,
                    "description": f"Day {day_num} activity: {activity['name']} - {activity['duration']}",
                    "coordinates": coordinates,
                    "weather_consideration": {
                        "temperature": weather_data["temperature"],
                        "condition": weather_data["condition"],
                        "recommended": "indoor" if activity["type"] in ["cultural", "educational", "shopping"] else "outdoor"
                    }
                }
                
                day_events.append(event)
                current_time += duration_hours + 1  # Add 1 hour buffer between activities
            
            # Add day to trip plan
            day_plan = {
                "day": day_num,
                "date": date_str,
                "weather": weather_data,
                "events": day_events,
                "summary": f"Day {day_num} - {len(day_events)} activities planned"
            }
            
            trip_plan["days"].append(day_plan)
        
        # Add trip summary
        total_events = sum(len(day["events"]) for day in trip_plan["days"])
        trip_plan["summary"] = {
            "total_days": num_days,
            "total_events": total_events,
            "estimated_cost": f"HKD {total_events * 150}",
            "weather_considerations": "Activities selected based on weather conditions"
        }
        
        logger.info(f"✅ Created {num_days}-day trip plan with {total_events} events")
        return json.dumps(trip_plan, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error creating trip plan: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error creating multi-day trip plan"
        }, ensure_ascii=False, indent=2)


@tool
def get_hong_kong_attractions(max_results: int = 5) -> str:
    """Get a limited list of popular Hong Kong attractions with coordinates
    
    Args:
        max_results: Maximum number of attractions to return (default: 5)
    
    Returns:
        JSON string containing top attractions with coordinates and types
    """
    logger.info(f"🏛️ Getting top {max_results} Hong Kong attractions")
    
    try:
        # Limit to top attractions only
        max_results = min(max_results, 10)  # Cap at 10
        
        attractions_list = []
        count = 0
        for name, info in HK_ATTRACTIONS.items():
            if count >= max_results:
                break
            attractions_list.append({
                "name": name,
                "coordinates": {
                    "lat": info["lat"],
                    "lng": info["lng"]
                },
                "type": info["type"],
                "location": "Hong Kong"
            })
            count += 1
        
        result = {
            "success": True,
            "attractions": attractions_list,
            "total_count": len(attractions_list),
            "message": f"Found top {len(attractions_list)} Hong Kong attractions (limited to {max_results})"
        }
        
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error getting attractions: {str(e)}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "Error retrieving attractions"
        }, ensure_ascii=False, indent=2)
