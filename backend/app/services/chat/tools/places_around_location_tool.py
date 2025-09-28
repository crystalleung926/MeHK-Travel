"""
Enhanced Places Around Location Search Tool
Handles queries like "what can I do around Tai Po Market" using web search
and returns properly structured place cards with map and event actions.
"""

import json
import logging
import re
import os
import requests
from typing import Dict, Any, List, Optional
from langchain.tools import tool

logger = logging.getLogger(__name__)

def geocode_location(location_name: str) -> Optional[Dict[str, float]]:
    """Geocode a location name to coordinates using Google Geocoding API"""
    try:
        api_key = os.getenv('GOOGLE_MAPS_API_KEY') or os.getenv('GOOGLE_API_KEY')
        if not api_key:
            logger.warning("Google Maps API key not found for geocoding")
            return None
        
        # Add Hong Kong context to improve accuracy
        query = f"{location_name}, Hong Kong"
        
        url = "https://maps.googleapis.com/maps/api/geocode/json"
        params = {
            'address': query,
            'key': api_key,
            'region': 'hk'  # Bias results to Hong Kong
        }
        
        response = requests.get(url, params=params, timeout=10)
        data = response.json()
        
        if data['status'] == 'OK' and data['results']:
            location = data['results'][0]['geometry']['location']
            coordinates = {
                'lat': location['lat'],
                'lng': location['lng']
            }
            logger.info(f"📍 Geocoded '{location_name}' to: {coordinates}")
            return coordinates
        else:
            logger.error(f"Geocoding failed for '{location_name}': {data.get('error_message', 'Unknown error')}")
            return None
            
    except Exception as e:
        logger.error(f"Error geocoding '{location_name}': {e}")
        return None

def search_places_nearby(center_location: str, search_type: str = "attractions") -> Dict[str, Any]:
    """Search for places around a specific location using Google Places API or web search"""
    try:
        # First, try to geocode the center location
        coordinates = geocode_location(center_location)
        
        # Use the enhanced web search tool
        from .langchain_web_tools import web_search_tool
        
        # Create enhanced search queries based on the location and search type
        search_queries = []
        
        if search_type == "attractions" or search_type == "things_to_do":
            search_queries = [
                f"things to do near {center_location} Hong Kong attractions",
                f"places to visit around {center_location} Hong Kong",
                f"tourist attractions near {center_location} Hong Kong"
            ]
        elif search_type == "restaurants":
            search_queries = [
                f"restaurants near {center_location} Hong Kong",
                f"food places around {center_location} Hong Kong",
                f"dining near {center_location} Hong Kong"
            ]
        elif search_type == "shopping":
            search_queries = [
                f"shopping near {center_location} Hong Kong",
                f"shops around {center_location} Hong Kong",
                f"markets near {center_location} Hong Kong"
            ]
        elif search_type == "toilet" or search_type == "bathroom":
            search_queries = [
                f"public toilet near {center_location} Hong Kong",
                f"bathroom near {center_location} Hong Kong",
                f"restroom near {center_location} Hong Kong",
                f"public washroom near {center_location} Hong Kong"
            ]
        else:
            search_queries = [
                f"places near {center_location} Hong Kong",
                f"activities around {center_location} Hong Kong"
            ]
        
        all_places = []
        
        # Search using multiple queries to get comprehensive results
        for query in search_queries[:2]:  # Limit to 2 queries to avoid too many API calls
            try:
                result_str = web_search_tool.invoke({"query": query, "max_results": 3, "search_type": "places"})
                result = json.loads(result_str)
                
                if result.get("success") and result.get("places"):
                    for place_data in result["places"]:
                        # Convert web search result to structured place format
                        place = convert_web_result_to_place(place_data, coordinates)
                        if place:
                            all_places.append(place)
                            
            except Exception as e:
                logger.error(f"Error processing search query '{query}': {e}")
                continue
        
        # Remove duplicates and limit results
        unique_places = []
        seen_names = set()
        
        for place in all_places:
            if place["name"].lower() not in seen_names:
                seen_names.add(place["name"].lower())
                unique_places.append(place)
                if len(unique_places) >= 6:  # Limit to 6 places
                    break
        
        return {
            "success": True,
            "location": center_location,
            "coordinates": coordinates,
            "search_type": search_type,
            "places": unique_places,
            "count": len(unique_places),
            "ui_action": "show_place_cards"
        }
        
    except Exception as e:
        logger.error(f"Error searching places near {center_location}: {e}")
        return {
            "success": False,
            "error": str(e),
            "message": f"Sorry, I couldn't find places around {center_location}. Please try a different location."
        }

def convert_web_result_to_place(web_result: Dict[str, Any], center_coords: Optional[Dict[str, float]] = None) -> Optional[Dict[str, Any]]:
    """Convert web search result to structured place format"""
    try:
        # Extract coordinates from address or use center coordinates as fallback
        place_coords = center_coords or {"lat": 22.3193, "lng": 114.1694}  # Default to Hong Kong
        
        # Try to extract coordinates from description or address
        if web_result.get("address"):
            coords = geocode_location(web_result["address"])
            if coords:
                place_coords = coords
        
        # Determine category from description and name
        category = determine_place_category(web_result.get("name", ""), web_result.get("description", ""))
        
        # Extract rating if available
        rating = extract_rating_from_text(web_result.get("description", ""))
        
        # Generate unique ID
        place_id = f"place_{hash(web_result.get('name', '') + web_result.get('url', ''))}"
        
        place = {
            "id": place_id,
            "name": web_result.get("name", "Unknown Place"),
            "description": web_result.get("description", ""),
            "position": place_coords,
            "address": web_result.get("address", ""),
            "category": category,
            "rating": rating,
            "website": "",  # No website links for real-time navigation
            "phone": web_result.get("phone", ""),
            "tags": extract_tags_from_description(web_result.get("description", "")),
            "priceLevel": determine_price_level(web_result.get("description", ""))
        }
        
        return place
        
    except Exception as e:
        logger.error(f"Error converting web result to place: {e}")
        return None

def determine_place_category(name: str, description: str) -> str:
    """Determine place category from name and description"""
    text = (name + " " + description).lower()
    
    # Category keywords mapping
    category_keywords = {
        "restaurant": ["restaurant", "food", "dining", "eat", "餐廳", "食", "茶餐廳", "酒樓"],
        "attraction": ["attraction", "tourist", "visit", "景點", "旅遊", "觀光", "museum", "temple", "park"],
        "shopping": ["shop", "market", "mall", "store", "購物", "商場", "市場", "店"],
        "entertainment": ["entertainment", "fun", "activity", "娛樂", "活動", "cinema", "ktv"],
        "culture": ["culture", "cultural", "history", "文化", "歷史", "heritage", "art"],
        "nature": ["nature", "natural", "outdoor", "自然", "戶外", "beach", "mountain", "hiking"],
        "transport": ["transport", "station", "terminal", "交通", "車站", "mtr", "bus"],
        "hotel": ["hotel", "accommodation", "stay", "酒店", "住宿", "guesthouse"]
    }
    
    for category, keywords in category_keywords.items():
        if any(keyword in text for keyword in keywords):
            return category
    
    return "other"

def extract_rating_from_text(text: str) -> Optional[float]:
    """Extract rating from text"""
    import re
    
    rating_patterns = [
        r'([0-9.]+)\s*分',
        r'([0-9.]+)\s*星',
        r'([0-9.]+)\s*★',
        r'([0-9.]+)\s*/\s*5',
        r'rating[:\s]*([0-9.]+)'
    ]
    
    for pattern in rating_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                rating = float(match.group(1))
                if 0 <= rating <= 5:
                    return rating
            except ValueError:
                continue
    
    return None

def extract_tags_from_description(description: str) -> List[str]:
    """Extract relevant tags from description"""
    tags = []
    
    # Common tag keywords
    tag_keywords = {
        "popular": ["popular", "famous", "well-known", "熱門", "著名"],
        "family": ["family", "kids", "children", "家庭", "小朋友"],
        "romantic": ["romantic", "couple", "date", "浪漫", "情侶"],
        "historic": ["historic", "history", "old", "歷史", "古"],
        "modern": ["modern", "new", "contemporary", "現代", "新"],
        "local": ["local", "traditional", "authentic", "本地", "傳統"],
        "scenic": ["scenic", "beautiful", "view", "景色", "美麗"]
    }
    
    description_lower = description.lower()
    
    for tag, keywords in tag_keywords.items():
        if any(keyword in description_lower for keyword in keywords):
            tags.append(tag)
    
    return tags[:3]  # Limit to 3 tags

def determine_price_level(description: str) -> str:
    """Determine price level from description"""
    description_lower = description.lower()
    
    if any(word in description_lower for word in ["free", "no charge", "免費", "免费"]):
        return "free"
    elif any(word in description_lower for word in ["expensive", "luxury", "premium", "昂貴", "豪華"]):
        return "high"
    elif any(word in description_lower for word in ["cheap", "budget", "affordable", "便宜", "實惠"]):
        return "low"
    else:
        return "medium"

@tool
def search_places_around_location_tool(
    location: str = "current location",
    search_type: str = "attractions",
    radius_km: float = 2.0
) -> str:
    """
    SECONDARY TOOL for tourist attractions and sightseeing spots using web search.
    Only use this for tourist attractions, museums, temples, heritage sites, and sightseeing.
    DO NOT use for restaurants, shops, toilets, or any commercial facilities - use search_nearby_facilities_tool instead.
    
    Args:
        location: The location to search around. Use "current location" unless user specifies otherwise (e.g., "Tai Po Market", "Central", "Tsim Sha Tsui")
        search_type: Type of places to search for ("attractions", "things_to_do", "museums", "temples") - NOT for commercial facilities
        radius_km: Search radius in kilometers (default: 2.0)
    
    Returns:
        JSON string with structured place results that will be displayed as place cards
    """
    logger.info(f"🔧 Searching for {search_type} around {location} within {radius_km}km")
    
    try:
        result = search_places_nearby(location, search_type)
        
        if result["success"] and result["places"]:
            logger.info(f"✅ Found {len(result['places'])} places around {location}")
            
            # Add UI instruction for frontend to show place cards
            result["ui_instruction"] = "show_place_cards"
            result["message"] = f"我找到了 {len(result['places'])} 個在{location}附近的{search_type}。你可以點擊「定位」查看地圖位置，或「加入行程」添加到你的活動列表中。"
            
        else:
            logger.warning(f"No places found around {location}")
            result["message"] = f"抱歉，我在{location}附近找不到相關的地點。請嘗試搜索其他位置或類型。"
        
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in search_places_around_location_tool: {e}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": f"搜索{location}附近地點時發生錯誤，請稍後再試。"
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)
