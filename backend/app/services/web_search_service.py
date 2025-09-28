import requests
import logging
import os
from typing import List, Dict, Any
import time
import random
from app.config.api_config import APIConfig

# Try to import GoogleSearchAPIWrapper, handle gracefully if not available
try:
    from langchain_google_community import GoogleSearchAPIWrapper
    GOOGLE_SEARCH_AVAILABLE = True
except ImportError:
    GoogleSearchAPIWrapper = None
    GOOGLE_SEARCH_AVAILABLE = False
    logging.warning("langchain_google_community not available. Web search will use fallback methods.")

class WebSearchService:
    """
    Web search service that integrates with Google Search via LangChain
    """
    
    def __init__(self):
        self.search_wrapper = None
        self._initialize_search()
    
    def _initialize_search(self):
        """Initialize the Google Search wrapper using LangChain"""
        try:
            if not GOOGLE_SEARCH_AVAILABLE:
                logging.warning("⚠️ LangChain Google Search not available. Using fallback methods.")
                return
            
            # Check if Google Search API credentials are available
            google_api_key = APIConfig.get_google_api_key()
            google_cse_id = APIConfig.GOOGLE_SEARCH_ENGINE_ID
            
            if google_api_key and google_cse_id:
                self.search_wrapper = GoogleSearchAPIWrapper(
                    google_api_key=google_api_key,
                    google_cse_id=google_cse_id,
                    k=10  # Maximum results
                )
                logging.info("✅ Google Search API initialized successfully with LangChain")
            else:
                logging.warning("⚠️ Google Search API credentials not found. Using fallback methods.")
                self.search_wrapper = None
        except Exception as e:
            logging.error(f"❌ Failed to initialize Google Search API: {e}")
            self.search_wrapper = None
        
        # Mock data for development
        self.mock_attractions = [
            "維多利亞港", "太平山頂", "迪士尼樂園", "廟街夜市", "蘭桂坊",
            "中環", "尖沙咀", "銅鑼灣", "西九文化區", "海洋公園",
            "天星小輪", "香港歷史博物館", "香港藝術館", "香港科學館",
            "香港太空館", "香港文化中心", "星光大道", "香港會議展覽中心"
        ]
        
        self.mock_categories = {
            "culture": ["博物館", "藝術館", "文化中心", "歷史建築"],
            "food": ["茶餐廳", "點心", "海鮮", "夜市", "米其林"],
            "nature": ["公園", "海灘", "山徑", "濕地", "自然保護區"],
            "shopping": ["商場", "市場", "購物中心", "免稅店", "品牌店"],
            "nightlife": ["酒吧", "夜總會", "卡拉OK", "夜宵", "夜生活"]
        }
    
    def search(self, query: str, category: str = "general", location: str = "Hong Kong", 
               language: str = "zh-TW", max_results: int = 10) -> List[Dict[str, Any]]:
        """
        Perform web search using LangChain Google Search
        """
        try:
            if not self.search_wrapper:
                logging.warning(f"Google API not configured - no search results for: {query}")
                return []  # Return empty results instead of fake data
            
            # Enhance query with location context for Hong Kong
            if location == "Hong Kong":
                enhanced_query = f"{query} Hong Kong"
            else:
                enhanced_query = query
            
            logging.info(f"Performing LangChain Google search for: {enhanced_query}")
            
            # Get search results using LangChain
            results = self.search_wrapper.results(enhanced_query, max_results)
            
            # Format results for our API
            formatted_results = []
            for result in results:
                # Try to get a relevant image for this result
                image_url = self._get_relevant_image(result.get("title", ""), enhanced_query)
                
                formatted_result = {
                    "title": result.get("title", "No title"),
                    "description": result.get("snippet", ""),
                    "url": result.get("link", ""),
                    "source": self._extract_domain(result.get("link", "")),
                    "image": image_url,
                    "category": category,
                    "publishedDate": None
                }
                formatted_results.append(formatted_result)
            
            logging.info(f"✅ LangChain Google search completed: {len(formatted_results)} results")
            return formatted_results
            
        except Exception as e:
            logging.error(f"❌ LangChain Google search error: {str(e)}")
            return []  # Return empty results instead of fake data
    
    def _extract_domain(self, url: str) -> str:
        """Extract domain from URL"""
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            return parsed.netloc
        except:
            return "Unknown"
    
    def _get_default_image(self) -> str:
        """Get a default image URL"""
        return "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400"
    
    def _get_relevant_image(self, title: str, query: str) -> str:
        """Get a relevant image for the search result using Google Custom Search API"""
        try:
            # Check if we have API credentials
            api_key = APIConfig.get_google_api_key()
            search_engine_id = APIConfig.GOOGLE_SEARCH_ENGINE_ID
            
            if not api_key or not search_engine_id:
                return self._get_default_image()
            
            # Use Google Custom Search API to find images
            search_query = f"{title} Hong Kong"
            image_search_url = "https://www.googleapis.com/customsearch/v1"
            
            params = {
                'key': api_key,
                'cx': search_engine_id,
                'q': search_query,
                'searchType': 'image',
                'num': 1,
                'safe': 'medium',
                'imgSize': 'medium',
                'imgType': 'photo'
            }
            
            response = requests.get(image_search_url, params=params, timeout=5)
            if response.status_code == 200:
                data = response.json()
                if 'items' in data and len(data['items']) > 0:
                    image_url = data['items'][0]['link']
                    logging.info(f"Found relevant image for '{title}': {image_url}")
                    return image_url
            
            # Fallback to default image
            return self._get_default_image()
            
        except Exception as e:
            logging.warning(f"Could not fetch image for '{title}': {str(e)}")
            return self._get_default_image()
    
    def search_images(self, query: str, location: str = "Hong Kong", 
                     language: str = "zh-TW", max_results: int = 20) -> List[Dict[str, Any]]:
        """
        Search for images related to the query
        """
        try:
            # Check if we have real Google API credentials
            if self.search_api_key and self.search_engine_id:
                logging.info(f"Performing real Google image search for: {query}")
                return self._perform_real_image_search(query, location, language, max_results)
            else:
                logging.warning(f"Google API not configured - no image results for: {query}")
                return []  # Return empty results instead of fake data
            
        except Exception as e:
            logging.error(f"Image search error: {str(e)}")
            return []  # Return empty results instead of fake data
    
    def get_suggestions(self, query: str) -> List[str]:
        """
        Get search suggestions based on partial query
        """
        try:
            if not self.search_wrapper:
                logging.warning(f"Google API not configured - no suggestions for: {query}")
                return []  # Return empty suggestions instead of fake data
            
            # For now, return empty suggestions since LangChain doesn't have built-in suggestions
            # In the future, we could implement autocomplete using Google's autocomplete API
            logging.info(f"Suggestions requested for: {query} (LangChain doesn't support suggestions)")
            return []
            
        except Exception as e:
            logging.error(f"Suggestions error: {str(e)}")
            return []
    
    def search_local(self, query: str, location: str = "Hong Kong", 
                    category: str = "attractions", language: str = "zh-TW", 
                    max_results: int = 15) -> List[Dict[str, Any]]:
        """
        Search for local Hong Kong attractions and activities
        """
        try:
            return self._get_mock_local_results(query, category, max_results)
            
        except Exception as e:
            logging.error(f"Local search error: {str(e)}")
            return self._get_mock_local_results(query, category, max_results)
    
    def _get_hong_kong_search_results(self, query: str, category: str, max_results: int) -> List[Dict[str, Any]]:
        """
        Generate realistic Hong Kong search results based on query
        """
        # Hong Kong tourism data
        hk_attractions = {
            "維多利亞港": {
                "description": "香港最著名的海港，夜景迷人，是遊客必訪之地。每晚8點有「幻彩詠香江」燈光音樂匯演。",
                "category": "景點",
                "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
                "source": "香港旅遊發展局"
            },
            "太平山頂": {
                "description": "俯瞰香港全景的最佳地點，山頂纜車體驗獨特，凌霄閣提供360度觀景台。",
                "category": "景點", 
                "image": "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400",
                "source": "山頂纜車有限公司"
            },
            "迪士尼樂園": {
                "description": "香港迪士尼樂園，適合家庭遊玩的主題公園，擁有獨特的香港特色景點。",
                "category": "主題公園",
                "image": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400", 
                "source": "香港迪士尼樂園"
            },
            "廟街夜市": {
                "description": "體驗香港夜生活的傳統夜市，美食和購物豐富，充滿地道風情。",
                "category": "夜市",
                "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400",
                "source": "廟街商會"
            },
            "蘭桂坊": {
                "description": "香港著名的酒吧和夜生活區域，匯聚各國美食和娛樂場所。",
                "category": "夜生活",
                "image": "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400",
                "source": "蘭桂坊協會"
            }
        }
        
        # Generate results based on query
        results = []
        query_lower = query.lower()
        
        for attraction, data in hk_attractions.items():
            if (query_lower in attraction.lower() or 
                any(keyword in query_lower for keyword in data["category"].lower().split()) or
                query_lower in data["description"].lower()):
                
                results.append({
                    "title": f"{attraction} - 香港旅遊指南",
                    "description": data["description"],
                    "url": f"https://www.discoverhongkong.com/{attraction.replace(' ', '-')}",
                    "image": data["image"],
                    "source": data["source"],
                    "publishedDate": "2024-01-01T00:00:00Z",
                    "category": data["category"]
                })
        
        # If no specific matches, return general Hong Kong tourism results
        if not results:
            results = [
                {
                    "title": f"{query} - 香港旅遊資訊",
                    "description": f"探索與{query}相關的香港旅遊景點、美食和活動。包含詳細的交通指南、開放時間和門票資訊。",
                    "url": f"https://www.discoverhongkong.com/search?q={query}",
                    "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
                    "source": "香港旅遊發展局",
                    "publishedDate": "2024-01-01T00:00:00Z",
                    "category": "旅遊"
                },
                {
                    "title": f"{query} - 本地活動推薦",
                    "description": f"發現與{query}相關的香港本地活動、展覽和體驗。讓您的香港之旅更加精彩和難忘。",
                    "url": f"https://www.timeout.com/hong-kong/search?q={query}",
                    "image": "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400",
                    "source": "Time Out Hong Kong",
                    "publishedDate": "2024-01-01T00:00:00Z",
                    "category": "活動"
                }
            ]
        
        return results[:max_results]

    def _get_mock_search_results(self, query: str, category: str, max_results: int) -> List[Dict[str, Any]]:
        """
        Generate mock search results
        """
        mock_results = [
            {
                "title": f"{query} - 香港旅遊指南",
                "description": f"探索香港與{query}相關的最佳景點、美食和活動。包含詳細的交通指南、開放時間和門票資訊。",
                "url": f"https://www.discoverhongkong.com/{query.replace(' ', '-')}",
                "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
                "source": "香港旅遊局",
                "publishedDate": "2024-01-15T00:00:00Z",
                "category": "旅遊"
            },
            {
                "title": f"{query} - 本地活動推薦",
                "description": f"發現{query}相關的香港本地活動、展覽和體驗。讓您的香港之旅更加精彩和難忘。",
                "url": f"https://www.timeout.com/hong-kong/{query.replace(' ', '-')}",
                "image": "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400",
                "source": "Time Out Hong Kong",
                "publishedDate": "2024-01-10T00:00:00Z",
                "category": "活動"
            },
            {
                "title": f"{query} - 美食與購物指南",
                "description": f"尋找{query}附近的美食餐廳和購物場所，體驗地道的香港生活和文化。",
                "url": f"https://www.openrice.com/hongkong/{query.replace(' ', '-')}",
                "image": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400",
                "source": "OpenRice",
                "publishedDate": "2024-01-08T00:00:00Z",
                "category": "美食"
            },
            {
                "title": f"{query} - 交通與住宿",
                "description": f"了解前往{query}的最佳交通方式和附近住宿推薦，讓您的行程更加便利。",
                "url": f"https://www.booking.com/hong-kong/{query.replace(' ', '-')}",
                "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400",
                "source": "Booking.com",
                "publishedDate": "2024-01-05T00:00:00Z",
                "category": "住宿"
            },
            {
                "title": f"{query} - 歷史文化",
                "description": f"深入了解{query}的歷史背景和文化意義，感受香港的獨特魅力。",
                "url": f"https://www.hkheritage.org/{query.replace(' ', '-')}",
                "image": "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400",
                "source": "香港文物古蹟",
                "publishedDate": "2024-01-03T00:00:00Z",
                "category": "文化"
            }
        ]
        
        return mock_results[:max_results]
    
    def _perform_real_search(self, query: str, category: str, location: str, 
                           language: str, max_results: int) -> List[Dict[str, Any]]:
        """
        Perform real search using Google Custom Search API
        """
        try:
            # Enhance query with location and category
            enhanced_query = f"{query} {location}"
            if category != "general":
                enhanced_query += f" {category}"
            
            # Prepare search parameters
            params = {
                'key': self.search_api_key,
                'cx': self.search_engine_id,
                'q': enhanced_query,
                'num': min(max_results, 10),  # Google API max is 10 per request
                'lr': f'lang_{language}',
                'safe': 'medium',
                'searchType': 'image' if category == 'images' else 'web'
            }
            
            # Make API request
            response = requests.get(self.base_url, params=params, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            # Process results
            results = []
            for item in data.get('items', []):
                result = {
                    'title': item.get('title', ''),
                    'description': item.get('snippet', ''),
                    'url': item.get('link', ''),
                    'image': item.get('pagemap', {}).get('cse_image', [{}])[0].get('src', ''),
                    'source': self._extract_domain(item.get('link', '')),
                    'publishedDate': item.get('pagemap', {}).get('metatags', [{}])[0].get('article:published_time', ''),
                    'category': category
                }
                results.append(result)
            
            return results
            
        except requests.exceptions.RequestException as e:
            logging.error(f"API request failed: {str(e)}")
            return self._get_mock_search_results(query, category, max_results)
        except Exception as e:
            logging.error(f"Search processing error: {str(e)}")
            return self._get_mock_search_results(query, category, max_results)
    
    def _extract_domain(self, url: str) -> str:
        """Extract domain name from URL"""
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            return parsed.netloc.replace('www.', '')
        except:
            return 'Unknown'
    
    def _get_mock_image_results(self, query: str, max_results: int) -> List[Dict[str, Any]]:
        """
        Generate mock image search results
        """
        image_urls = [
            "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
            "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400",
            "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400",
            "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400",
            "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400",
            "https://images.unsplash.com/photo-1587474260244-9d6a0b6b0b0b?w=400",
            "https://images.unsplash.com/photo-1594736797933-d0401ba2fe65?w=400",
            "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4e4?w=400"
        ]
        
        mock_results = []
        for i, image_url in enumerate(image_urls[:max_results]):
            mock_results.append({
                "title": f"{query} - 圖片 {i + 1}",
                "description": f"與{query}相關的精美圖片",
                "url": image_url,
                "image": image_url,
                "source": "Unsplash",
                "publishedDate": "2024-01-01T00:00:00Z",
                "category": "圖片"
            })
        
        return mock_results
    
    def _get_mock_local_results(self, query: str, category: str, max_results: int) -> List[Dict[str, Any]]:
        """
        Generate mock local search results
        """
        local_attractions = [
            {
                "title": f"{query} - 維多利亞港",
                "description": "香港最著名的海港，夜景迷人，是遊客必訪之地",
                "category": "景點"
            },
            {
                "title": f"{query} - 太平山頂",
                "description": "俯瞰香港全景的最佳地點，纜車體驗獨特",
                "category": "景點"
            },
            {
                "title": f"{query} - 廟街夜市",
                "description": "體驗香港夜生活的傳統夜市，美食和購物豐富",
                "category": "夜市"
            },
            {
                "title": f"{query} - 蘭桂坊",
                "description": "香港著名的酒吧和夜生活區域",
                "category": "夜生活"
            },
            {
                "title": f"{query} - 迪士尼樂園",
                "description": "香港迪士尼樂園，適合家庭遊玩的主題公園",
                "category": "主題公園"
            },
            {
                "title": f"{query} - 中環",
                "description": "香港的金融中心，現代與傳統完美融合",
                "category": "商業區"
            },
            {
                "title": f"{query} - 尖沙咀",
                "description": "購物和娛樂的天堂，維多利亞港美景盡收眼底",
                "category": "購物區"
            },
            {
                "title": f"{query} - 銅鑼灣",
                "description": "繁華的商業區，購物和美食的集中地",
                "category": "商業區"
            }
        ]
        
        mock_results = []
        for i, attraction in enumerate(local_attractions[:max_results]):
            mock_results.append({
                "title": attraction["title"],
                "description": attraction["description"],
                "url": f"https://www.discoverhongkong.com/{query}-{i}",
                "image": f"https://images.unsplash.com/photo-{1506905925346 + i}?w=400",
                "source": "香港旅遊局",
                "publishedDate": "2024-01-01T00:00:00Z",
                "category": attraction["category"]
            })
        
        return mock_results
