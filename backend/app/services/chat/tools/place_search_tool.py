"""
Place Search Tool for AI Assistant
Allows AI to search for places and return structured place data
"""

import json
import logging
from typing import Dict, List, Optional, Any
from langchain.tools import tool

logger = logging.getLogger(__name__)

@tool
def search_places_tool(
    query: str,
    location: Optional[str] = "Hong Kong",
    category: Optional[str] = None,
    limit: int = 5
) -> str:
    """
    Search for places in Hong Kong based on query and category.
    
    Args:
        query: Search query (e.g., "restaurants", "tourist attractions", "shopping malls")
        location: Location to search in (default: "Hong Kong")
        category: Place category filter (restaurant, attraction, shopping, hotel, etc.)
        limit: Maximum number of results to return (default: 5)
    
    Returns:
        JSON string with place search results
    """
    try:
        logger.info(f"🔍 Searching places: {query} in {location}")
        
        # Mock place data - in a real implementation, this would query a database or external API
        places = _get_mock_places(query, category, limit)
        
        result = {
            "success": True,
            "query": query,
            "location": location,
            "category": category,
            "places": places,
            "count": len(places),
            "message": f"找到 {len(places)} 個相關地點"
        }
        
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error searching places: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "搜尋地點時發生錯誤"
        })

def _get_mock_places(query: str, category: Optional[str], limit: int) -> List[Dict[str, Any]]:
    """Generate mock place data based on query"""
    
    # Base place data
    base_places = [
        {
            "id": "place_1",
            "name": "龍景軒",
            "description": "米芝蓮三星粵菜餐廳，全球首間獲三星評級的中菜廳",
            "position": {"lat": 22.2847, "lng": 114.1581},
            "address": "香港中環金融街8號四季酒店4樓",
            "category": "restaurant",
            "rating": 4.8,
            "priceLevel": "luxury",
            "openingHours": {
                "monday": {"open": "12:00", "close": "14:30"},
                "tuesday": {"open": "12:00", "close": "14:30"},
                "wednesday": {"open": "12:00", "close": "14:30"},
                "thursday": {"open": "12:00", "close": "14:30"},
                "friday": {"open": "12:00", "close": "14:30"},
                "saturday": {"open": "12:00", "close": "14:30"},
                "sunday": {"open": "12:00", "close": "14:30"}
            },
            "photos": ["https://example.com/lungkingheen1.jpg"],
            "website": "https://www.fourseasons.com/hongkong/dining/restaurants/lung_king_heen/",
            "phone": "+852 3196 8888",
            "amenities": ["WiFi", "停車場", "無障礙設施", "維港景觀"],
            "tags": ["米芝蓮三星", "粵菜", "高級餐廳", "維港景觀"]
        },
        {
            "id": "place_2",
            "name": "勝香園",
            "description": "中環街坊至愛大排檔，50年老字號",
            "position": {"lat": 22.2819, "lng": 114.1556},
            "address": "中環結志街2號",
            "category": "restaurant",
            "rating": 4.2,
            "priceLevel": "low",
            "openingHours": {
                "monday": {"open": "16:00", "close": "20:00"},
                "tuesday": {"open": "16:00", "close": "20:00"},
                "wednesday": {"open": "16:00", "close": "20:00"},
                "thursday": {"open": "16:00", "close": "20:00"},
                "friday": {"open": "16:00", "close": "20:00"},
                "saturday": {"open": "16:00", "close": "20:00"},
                "sunday": {"open": "16:00", "close": "20:00"}
            },
            "photos": ["https://example.com/singheungyuen1.jpg"],
            "website": "",
            "phone": "",
            "amenities": ["大排檔", "街頭美食"],
            "tags": ["大排檔", "港式", "街頭美食", "老字號"]
        },
        {
            "id": "place_3",
            "name": "Arcane",
            "description": "米芝蓮一星，本地創作料理（Hong Kong-inspired fine dining）",
            "position": {"lat": 22.2819, "lng": 114.1556},
            "address": "中環安蘭街4號地舖",
            "category": "restaurant",
            "rating": 4.6,
            "priceLevel": "high",
            "openingHours": {
                "monday": {"open": "18:00", "close": "23:00"},
                "tuesday": {"open": "18:00", "close": "23:00"},
                "wednesday": {"open": "18:00", "close": "23:00"},
                "thursday": {"open": "18:00", "close": "23:00"},
                "friday": {"open": "18:00", "close": "23:00"},
                "saturday": {"open": "18:00", "close": "23:00"},
                "sunday": {"open": "18:00", "close": "23:00"}
            },
            "photos": ["https://example.com/arcane1.jpg"],
            "website": "https://www.arcane.hk",
            "phone": "+852 2728 0178",
            "amenities": ["WiFi", "配酒選單", "無障礙設施"],
            "tags": ["米芝蓮一星", "創作料理", "香港元素", "fine dining"]
        },
        {
            "id": "place_4",
            "name": "Stockton",
            "description": "隱蔽式調酒酒吧 + 精緻小食，亞洲50最佳酒吧之一",
            "position": {"lat": 22.2819, "lng": 114.1556},
            "address": "中環伊利近街37號地下",
            "category": "restaurant",
            "rating": 4.4,
            "priceLevel": "high",
            "openingHours": {
                "monday": {"open": "17:00", "close": "01:00"},
                "tuesday": {"open": "17:00", "close": "01:00"},
                "wednesday": {"open": "17:00", "close": "01:00"},
                "thursday": {"open": "17:00", "close": "01:00"},
                "friday": {"open": "17:00", "close": "01:00"},
                "saturday": {"open": "17:00", "close": "01:00"},
                "sunday": {"open": "17:00", "close": "01:00"}
            },
            "photos": ["https://example.com/stockton1.jpg"],
            "website": "https://www.stockton.com.hk",
            "phone": "+852 2810 1122",
            "amenities": ["調酒", "精緻小食", "隱蔽式酒吧"],
            "tags": ["酒吧", "調酒", "隱蔽式", "蘇豪區"]
        },
        {
            "id": "place_5",
            "name": "中環國際金融中心",
            "description": "香港地標性建築，集辦公、購物、餐飲於一體",
            "position": {"lat": 22.2847, "lng": 114.1581},
            "address": "香港中環金融街8號",
            "category": "shopping",
            "rating": 4.5,
            "priceLevel": "high",
            "openingHours": {
                "monday": {"open": "10:00", "close": "22:00"},
                "tuesday": {"open": "10:00", "close": "22:00"},
                "wednesday": {"open": "10:00", "close": "22:00"},
                "thursday": {"open": "10:00", "close": "22:00"},
                "friday": {"open": "10:00", "close": "22:00"},
                "saturday": {"open": "10:00", "close": "22:00"},
                "sunday": {"open": "10:00", "close": "22:00"}
            },
            "photos": ["https://example.com/ifc1.jpg", "https://example.com/ifc2.jpg"],
            "website": "https://www.ifc.com.hk",
            "phone": "+852 2295 3308",
            "amenities": ["WiFi", "停車場", "無障礙設施"],
            "tags": ["購物", "餐飲", "辦公", "地標"]
        },
        {
            "id": "place_6",
            "name": "太平山頂",
            "description": "香港最高峰，俯瞰維多利亞港和香港全景的最佳地點",
            "position": {"lat": 22.2719, "lng": 114.1494},
            "address": "香港山頂道128號",
            "category": "attraction",
            "rating": 4.7,
            "priceLevel": "medium",
            "openingHours": {
                "monday": {"open": "07:00", "close": "24:00"},
                "tuesday": {"open": "07:00", "close": "24:00"},
                "wednesday": {"open": "07:00", "close": "24:00"},
                "thursday": {"open": "07:00", "close": "24:00"},
                "friday": {"open": "07:00", "close": "24:00"},
                "saturday": {"open": "07:00", "close": "24:00"},
                "sunday": {"open": "07:00", "close": "24:00"}
            },
            "photos": ["https://example.com/peak1.jpg", "https://example.com/peak2.jpg"],
            "website": "https://www.thepeak.com.hk",
            "phone": "+852 2849 0668",
            "amenities": ["纜車", "觀景台", "餐廳", "紀念品店"],
            "tags": ["觀光", "纜車", "夜景", "山頂"]
        },
        {
            "id": "place_7",
            "name": "蘭桂坊",
            "description": "香港著名的夜生活區，酒吧和餐廳聚集地",
            "position": {"lat": 22.2819, "lng": 114.1556},
            "address": "香港中環蘭桂坊",
            "category": "entertainment",
            "rating": 4.2,
            "priceLevel": "high",
            "openingHours": {
                "monday": {"open": "18:00", "close": "02:00"},
                "tuesday": {"open": "18:00", "close": "02:00"},
                "wednesday": {"open": "18:00", "close": "02:00"},
                "thursday": {"open": "18:00", "close": "02:00"},
                "friday": {"open": "18:00", "close": "03:00"},
                "saturday": {"open": "18:00", "close": "03:00"},
                "sunday": {"open": "18:00", "close": "02:00"}
            },
            "photos": ["https://example.com/lkf1.jpg"],
            "website": "https://www.lan-kwai-fong.com",
            "phone": "+852 2525 0000",
            "amenities": ["酒吧", "餐廳", "夜店", "戶外座位"],
            "tags": ["夜生活", "酒吧", "餐廳", "娛樂"]
        },
        {
            "id": "place_8",
            "name": "海港城",
            "description": "香港最大的購物中心，擁有超過450間商店",
            "position": {"lat": 22.2950, "lng": 114.1700},
            "address": "香港尖沙咀廣東道3-27號",
            "category": "shopping",
            "rating": 4.3,
            "priceLevel": "high",
            "openingHours": {
                "monday": {"open": "10:00", "close": "22:00"},
                "tuesday": {"open": "10:00", "close": "22:00"},
                "wednesday": {"open": "10:00", "close": "22:00"},
                "thursday": {"open": "10:00", "close": "22:00"},
                "friday": {"open": "10:00", "close": "22:00"},
                "saturday": {"open": "10:00", "close": "22:00"},
                "sunday": {"open": "10:00", "close": "22:00"}
            },
            "photos": ["https://example.com/harbour1.jpg", "https://example.com/harbour2.jpg"],
            "website": "https://www.harbourcity.com.hk",
            "phone": "+852 2118 8666",
            "amenities": ["購物", "餐飲", "電影院", "停車場"],
            "tags": ["購物", "商場", "餐飲", "娛樂"]
        },
        {
            "id": "place_9",
            "name": "廟街夜市",
            "description": "香港最著名的夜市，體驗本地文化和美食",
            "position": {"lat": 22.3070, "lng": 114.1720},
            "address": "香港油麻地廟街",
            "category": "entertainment",
            "rating": 4.0,
            "priceLevel": "low",
            "openingHours": {
                "monday": {"open": "18:00", "close": "24:00"},
                "tuesday": {"open": "18:00", "close": "24:00"},
                "wednesday": {"open": "18:00", "close": "24:00"},
                "thursday": {"open": "18:00", "close": "24:00"},
                "friday": {"open": "18:00", "close": "24:00"},
                "saturday": {"open": "18:00", "close": "24:00"},
                "sunday": {"open": "18:00", "close": "24:00"}
            },
            "photos": ["https://example.com/temple1.jpg"],
            "website": "https://www.temple-street.com",
            "phone": "+852 2385 1234",
            "amenities": ["夜市", "美食", "紀念品", "算命"],
            "tags": ["夜市", "美食", "文化", "購物"]
        },
        {
            "id": "place_10",
            "name": "大埔墟市場",
            "description": "新界大埔的傳統市場，體驗本地生活和文化",
            "position": {"lat": 22.4500, "lng": 114.1700},
            "address": "香港新界大埔墟",
            "category": "attraction",
            "rating": 4.3,
            "priceLevel": "low",
            "openingHours": {
                "monday": {"open": "06:00", "close": "20:00"},
                "tuesday": {"open": "06:00", "close": "20:00"},
                "wednesday": {"open": "06:00", "close": "20:00"},
                "thursday": {"open": "06:00", "close": "20:00"},
                "friday": {"open": "06:00", "close": "20:00"},
                "saturday": {"open": "06:00", "close": "20:00"},
                "sunday": {"open": "06:00", "close": "20:00"}
            },
            "photos": ["https://example.com/taipo1.jpg"],
            "website": "",
            "phone": "",
            "amenities": ["市場", "美食", "傳統文化", "MTR站"],
            "tags": ["市場", "大埔", "傳統", "文化", "Tai Po Market"]
        },
        {
            "id": "place_11",
            "name": "Kai Tak Sport Center",
            "description": "啟德體育中心，香港大型綜合體育設施",
            "position": {"lat": 22.30399, "lng": 114.20817},
            "address": "香港九龍啟德",
            "category": "attraction",
            "rating": 4.5,
            "priceLevel": "medium",
            "openingHours": {
                "monday": {"open": "06:00", "close": "22:00"},
                "tuesday": {"open": "06:00", "close": "22:00"},
                "wednesday": {"open": "06:00", "close": "22:00"},
                "thursday": {"open": "06:00", "close": "22:00"},
                "friday": {"open": "06:00", "close": "22:00"},
                "saturday": {"open": "06:00", "close": "22:00"},
                "sunday": {"open": "06:00", "close": "22:00"}
            },
            "photos": ["https://example.com/kaitak1.jpg"],
            "website": "https://www.kaitaksportcenter.hk",
            "phone": "+852 1234 5678",
            "amenities": ["體育設施", "停車場", "無障礙設施", "更衣室"],
            "tags": ["體育", "運動", "啟德", "Kai Tak", "Sport Center", "體育中心"]
        }
    ]
    
    # Filter by category if specified
    if category:
        filtered_places = [place for place in base_places if place["category"] == category]
    else:
        filtered_places = base_places
    
    # Filter by query keywords
    query_lower = query.lower()
    relevant_places = []
    
    # Restaurant-specific keywords
    restaurant_keywords = ["餐廳", "restaurant", "食", "吃", "food", "dining", "cafe", "咖啡", "bar", "酒吧", "推薦", "recommend"]
    
    for place in filtered_places:
        # Check if query matches place name, description, or tags
        if (query_lower in place["name"].lower() or 
            query_lower in place["description"].lower() or
            any(query_lower in tag.lower() for tag in place["tags"])):
            relevant_places.append(place)
        # Special case for restaurant queries
        elif category == "restaurant" and any(keyword in query_lower for keyword in restaurant_keywords):
            relevant_places.append(place)
        # Special case for Tai Po Market
        elif "tai po market" in query_lower and "大埔" in place["name"]:
            relevant_places.append(place)
    
    # If no specific matches, return all filtered places
    if not relevant_places:
        relevant_places = filtered_places
    
    # Limit results
    return relevant_places[:limit]

@tool
def get_place_details_tool(place_id: str) -> str:
    """
    Get detailed information about a specific place.
    
    Args:
        place_id: Unique identifier for the place
    
    Returns:
        JSON string with detailed place information
    """
    try:
        logger.info(f"📍 Getting place details: {place_id}")
        
        # Mock detailed place data
        place_details = _get_place_details(place_id)
        
        if not place_details:
            return json.dumps({
                "success": False,
                "error": "Place not found",
                "message": f"找不到ID為 {place_id} 的地點"
            })
        
        result = {
            "success": True,
            "place": place_details,
            "message": f"已獲取 {place_details['name']} 的詳細資訊"
        }
        
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error getting place details: {e}")
        return json.dumps({
            "success": False,
            "error": str(e),
            "message": "獲取地點詳情時發生錯誤"
        })

def _get_place_details(place_id: str) -> Optional[Dict[str, Any]]:
    """Get detailed information for a specific place"""
    
    # Mock detailed place data
    place_details_map = {
        "place_1": {
            "id": "place_1",
            "name": "中環國際金融中心",
            "description": "香港地標性建築，集辦公、購物、餐飲於一體。IFC是香港金融區的核心，提供世界級的購物和餐飲體驗。",
            "position": {"lat": 22.2847, "lng": 114.1581},
            "address": "香港中環金融街8號",
            "category": "shopping",
            "rating": 4.5,
            "priceLevel": "high",
            "openingHours": {
                "monday": {"open": "10:00", "close": "22:00"},
                "tuesday": {"open": "10:00", "close": "22:00"},
                "wednesday": {"open": "10:00", "close": "22:00"},
                "thursday": {"open": "10:00", "close": "22:00"},
                "friday": {"open": "10:00", "close": "22:00"},
                "saturday": {"open": "10:00", "close": "22:00"},
                "sunday": {"open": "10:00", "close": "22:00"}
            },
            "photos": ["https://example.com/ifc1.jpg", "https://example.com/ifc2.jpg"],
            "website": "https://www.ifc.com.hk",
            "phone": "+852 2295 3308",
            "amenities": ["WiFi", "停車場", "無障礙設施", "兒童遊樂區"],
            "tags": ["購物", "餐飲", "辦公", "地標"],
            "reviews": [
                {
                    "id": "review_1",
                    "author": "張先生",
                    "rating": 5,
                    "text": "非常棒的購物中心，品牌齊全，環境優雅",
                    "date": "2024-01-15",
                    "helpful": 12
                },
                {
                    "id": "review_2",
                    "author": "李女士",
                    "rating": 4,
                    "text": "交通便利，餐飲選擇多，但價格較高",
                    "date": "2024-01-10",
                    "helpful": 8
                }
            ]
        }
    }
    
    return place_details_map.get(place_id)
