"""
Map Control Tool for AI Assistant
Allows AI to control map features like routes, markers, and navigation modes
"""

import json
import logging
from typing import Dict, List, Optional, Any
from langchain.tools import tool

logger = logging.getLogger(__name__)

@tool
def control_map_tool(
    action: str,
    coordinates: Optional[List[Dict[str, float]]] = None,
    route_mode: Optional[str] = None,
    marker_data: Optional[Dict[str, Any]] = None,
    map_settings: Optional[Dict[str, Any]] = None
) -> str:
    """
    Control map features including routes, markers, and navigation modes.
    
    Args:
        action: The map action to perform ('calculate_route', 'add_marker', 'set_mode', 'clear_map', 'show_facilities')
        coordinates: List of coordinates for route calculation [{"lat": 22.2819, "lng": 114.1556}, ...]
        route_mode: Route mode ('normal', 'rain_avoidance', 'accessible', 'metro_exit')
        marker_data: Marker information {"position": {"lat": 22.2819, "lng": 114.1556}, "title": "Location", "type": "event"}
        map_settings: Map display settings {"show_shelters": true, "show_elevators": false, "show_luggage": true}
    
    Returns:
        JSON string with action result and map control instructions
    """
    try:
        logger.info(f"🗺️ Map control action: {action}")
        
        if action == "calculate_route":
            return _handle_route_calculation(coordinates, route_mode)
        elif action == "add_marker":
            return _handle_add_marker(marker_data)
        elif action == "set_mode":
            return _handle_set_mode(map_settings)
        elif action == "clear_map":
            return _handle_clear_map()
        elif action == "show_facilities":
            return _handle_show_facilities(map_settings)
        else:
            return json.dumps({
                "success": False,
                "error": f"Unknown action: {action}",
                "available_actions": ["calculate_route", "add_marker", "set_mode", "clear_map", "show_facilities"]
            })
            
    except Exception as e:
        logger.error(f"❌ Error in map control tool: {e}")
        return json.dumps({
            "success": False,
            "error": str(e)
        })

def _handle_route_calculation(coordinates: Optional[List[Dict[str, float]]], route_mode: Optional[str]) -> str:
    """Handle route calculation requests"""
    if not coordinates or len(coordinates) < 2:
        # Check if we only have destination (need user's current location)
        if coordinates and len(coordinates) == 1:
            destination = coordinates[0]
            return json.dumps({
                "success": False,
                "error": "Need user's current location for route calculation",
                "intervention_required": True,
                "intervention_type": "location_permission",
                "message": "I need your current location to calculate the route. Please allow location access in your browser.",
                "destination": destination,
                "action": "request_location_permission"
            })
        else:
            return json.dumps({
                "success": False,
                "error": "At least 2 coordinates required for route calculation"
            })
    
    # Convert coordinates to the format expected by frontend
    waypoints = [{"lat": coord["lat"], "lng": coord["lng"]} for coord in coordinates]
    
    result = {
        "success": True,
        "action": "calculate_route",
        "waypoints": waypoints,
        "route_mode": route_mode or "normal",
        "message": _get_route_message(route_mode, len(waypoints))
    }
    
    return json.dumps(result, ensure_ascii=False)

def _handle_add_marker(marker_data: Optional[Dict[str, Any]]) -> str:
    """Handle marker addition requests"""
    if not marker_data:
        return json.dumps({
            "success": False,
            "error": "Marker data required"
        })
    
    result = {
        "success": True,
        "action": "add_marker",
        "marker_data": marker_data,
        "message": f"已在地圖上添加標記：{marker_data.get('title', '未知位置')}"
    }
    
    return json.dumps(result, ensure_ascii=False)

def _handle_set_mode(map_settings: Optional[Dict[str, Any]]) -> str:
    """Handle map mode settings"""
    if not map_settings:
        return json.dumps({
            "success": False,
            "error": "Map settings required"
        })
    
    result = {
        "success": True,
        "action": "set_mode",
        "map_settings": map_settings,
        "message": _get_mode_message(map_settings)
    }
    
    return json.dumps(result, ensure_ascii=False)

def _handle_clear_map() -> str:
    """Handle map clearing requests"""
    result = {
        "success": True,
        "action": "clear_map",
        "message": "已清除地圖上的所有標記和路線"
    }
    
    return json.dumps(result, ensure_ascii=False)

def _handle_show_facilities(map_settings: Optional[Dict[str, Any]]) -> str:
    """Handle facility display requests"""
    if not map_settings:
        return json.dumps({
            "success": False,
            "error": "Facility settings required"
        })
    
    result = {
        "success": True,
        "action": "show_facilities",
        "map_settings": map_settings,
        "message": _get_facility_message(map_settings)
    }
    
    return json.dumps(result, ensure_ascii=False)

def _get_route_message(route_mode: Optional[str], waypoint_count: int) -> str:
    """Generate appropriate route message"""
    mode_messages = {
        "normal": "已計算一般路線",
        "rain_avoidance": "已計算避雨路線，優先選擇有遮雨的路徑",
        "accessible": "已計算無障礙路線，優先選擇電梯和斜坡",
        "metro_exit": "已計算地鐵出口路線，選擇最佳出口"
    }
    
    base_message = mode_messages.get(route_mode, "已計算路線")
    return f"{base_message}，共{waypoint_count}個站點"

def _get_mode_message(map_settings: Dict[str, Any]) -> str:
    """Generate mode setting message"""
    messages = []
    
    if map_settings.get("show_shelters"):
        messages.append("顯示遮雨點")
    if map_settings.get("show_elevators"):
        messages.append("顯示電梯")
    if map_settings.get("show_luggage"):
        messages.append("顯示行李寄存")
    if map_settings.get("rain_avoidance_mode"):
        messages.append("開啟避雨模式")
    if map_settings.get("accessible_mode"):
        messages.append("開啟無障礙模式")
    
    if messages:
        return f"已設置地圖模式：{', '.join(messages)}"
    else:
        return "已更新地圖設置"

def _get_facility_message(map_settings: Dict[str, Any]) -> str:
    """Generate facility display message"""
    facilities = []
    
    if map_settings.get("show_shelters"):
        facilities.append("遮雨設施")
    if map_settings.get("show_elevators"):
        facilities.append("電梯")
    if map_settings.get("show_luggage"):
        facilities.append("行李寄存點")
    if map_settings.get("show_metro_exits"):
        facilities.append("地鐵出口")
    
    if facilities:
        return f"已顯示附近{facilities[0]}，共{len(facilities)}類設施"
    else:
        return "已顯示附近設施"

@tool
def get_nearby_facilities_tool(
    location: Dict[str, float],
    facility_types: List[str],
    radius: int = 500
) -> str:
    """
    Get nearby facilities based on location and types.
    
    Args:
        location: {"lat": 22.2819, "lng": 114.1556}
        facility_types: List of facility types ["shelters", "elevators", "luggage_storage", "metro_exits"]
        radius: Search radius in meters (default: 500)
    
    Returns:
        JSON string with nearby facilities information
    """
    try:
        logger.info(f"🔍 Getting nearby facilities: {facility_types} within {radius}m of {location}")
        
        # This would typically query a database or external service
        # For now, we'll return a structured response
        facilities = {
            "shelters": [
                {
                    "name": "中環行人天橋",
                    "position": {"lat": 22.2819, "lng": 114.1556},
                    "type": "bridge",
                    "distance": 150
                }
            ],
            "elevators": [
                {
                    "name": "中環站A出口電梯",
                    "position": {"lat": 22.2819, "lng": 114.1556},
                    "type": "elevator",
                    "distance": 200
                }
            ],
            "luggage_storage": [
                {
                    "name": "中環站行李寄存櫃",
                    "position": {"lat": 22.2819, "lng": 114.1556},
                    "type": "locker",
                    "distance": 100,
                    "price": "HKD 20-40/天"
                }
            ],
            "metro_exits": [
                {
                    "name": "中環站A出口",
                    "position": {"lat": 22.2819, "lng": 114.1556},
                    "type": "metro_exit",
                    "distance": 50
                }
            ]
        }
        
        result = {
            "success": True,
            "location": location,
            "radius": radius,
            "facilities": {facility_type: facilities.get(facility_type, []) for facility_type in facility_types},
            "message": f"找到{sum(len(facilities.get(ft, [])) for ft in facility_types)}個附近設施"
        }
        
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error getting nearby facilities: {e}")
        return json.dumps({
            "success": False,
            "error": str(e)
        })

@tool
def suggest_route_optimization_tool(
    current_route: List[Dict[str, float]],
    user_preferences: Dict[str, Any]
) -> str:
    """
    Suggest route optimizations based on user preferences and conditions.
    
    Args:
        current_route: Current route waypoints [{"lat": 22.2819, "lng": 114.1556}, ...]
        user_preferences: {"avoid_rain": true, "accessible": false, "fastest": true, "scenic": false}
    
    Returns:
        JSON string with route optimization suggestions
    """
    try:
        logger.info(f"🎯 Suggesting route optimization for {len(current_route)} waypoints")
        
        suggestions = []
        
        if user_preferences.get("avoid_rain"):
            suggestions.append({
                "type": "rain_avoidance",
                "message": "建議開啟避雨模式，選擇有遮雨的路徑",
                "benefit": "減少80%的淋雨風險"
            })
        
        if user_preferences.get("accessible"):
            suggestions.append({
                "type": "accessible",
                "message": "建議開啟無障礙模式，優先選擇電梯和斜坡",
                "benefit": "適合輪椅使用者和攜帶行李的旅客"
            })
        
        if user_preferences.get("fastest"):
            suggestions.append({
                "type": "fastest",
                "message": "建議選擇地鐵出口路線，減少步行距離",
                "benefit": "節省15-20分鐘步行時間"
            })
        
        if user_preferences.get("scenic"):
            suggestions.append({
                "type": "scenic",
                "message": "建議選擇海濱長廊路線，欣賞維多利亞港景色",
                "benefit": "增加觀光體驗"
            })
        
        result = {
            "success": True,
            "current_route": current_route,
            "suggestions": suggestions,
            "message": f"已分析路線，提供{len(suggestions)}個優化建議"
        }
        
        return json.dumps(result, ensure_ascii=False)
        
    except Exception as e:
        logger.error(f"❌ Error suggesting route optimization: {e}")
        return json.dumps({
            "success": False,
            "error": str(e)
        })
