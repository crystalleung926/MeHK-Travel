from langchain_core.tools import tool
import logging
import json
import os
from typing import Dict, Any, List, Optional

# Try to import GoogleSearchAPIWrapper, handle gracefully if not available
try:
    from langchain_google_community import GoogleSearchAPIWrapper
    GOOGLE_SEARCH_AVAILABLE = True
except ImportError:
    GoogleSearchAPIWrapper = None
    GOOGLE_SEARCH_AVAILABLE = False
    logging.warning("langchain_google_community not available. Web search will use fallback methods.")

logger = logging.getLogger(__name__)


class LangChainWebSearch:
    """Wrapper for LangChain Google Search with enhanced functionality"""
    
    def __init__(self):
        self.search_wrapper = None
        self._initialize_search()
    
    def _initialize_search(self):
        """Initialize the Google Search wrapper"""
        try:
            # Check if Google Search API credentials are available
            google_api_key = os.getenv("GOOGLE_API_KEY")
            google_cse_id = os.getenv("GOOGLE_CSE_ID")
            
            if google_api_key and google_cse_id:
                self.search_wrapper = GoogleSearchAPIWrapper(
                    google_api_key=google_api_key,
                    google_cse_id=google_cse_id,
                    k=10  # Maximum results
                )
                logger.info("✅ Google Search API initialized successfully")
            else:
                logger.warning("⚠️ Google Search API credentials not found. Using fallback methods.")
                self.search_wrapper = None
        except Exception as e:
            logger.error(f"❌ Failed to initialize Google Search API: {e}")
            self.search_wrapper = None
    
    def search(self, query: str, max_results: int = 5, search_type: str = "general") -> Dict[str, Any]:
        """Perform web search using LangChain Google Search"""
        try:
            if not self.search_wrapper:
                return self._fallback_search(query, max_results, search_type)
            
            # Perform search
            if search_type == "places":
                # Add location context for places
                enhanced_query = f"{query} Hong Kong location address"
            elif search_type == "events":
                # Add event context
                enhanced_query = f"{query} Hong Kong event date time"
            else:
                enhanced_query = query
            
            # Get search results
            results = self.search_wrapper.results(enhanced_query, max_results)
            
            # Format results based on search type
            if search_type == "places":
                return self._format_places_results(query, results, max_results)
            elif search_type == "events":
                return self._format_events_results(query, results, max_results)
            else:
                return self._format_general_results(query, results, max_results)
                
        except Exception as e:
            logger.error(f"❌ Google Search failed: {e}")
            return self._fallback_search(query, max_results, search_type)
    
    def _format_places_results(self, query: str, results: List[Dict], max_results: int) -> Dict[str, Any]:
        """Format search results for places"""
        places = []
        
        for result in results[:max_results]:
            place = {
                "name": result.get("title", "Unknown Place"),
                "url": result.get("link", ""),
                "description": result.get("snippet", ""),
                "website": self._extract_domain(result.get("link", "")),
                "address": self._extract_address_from_snippet(result.get("snippet", "")),
                "rating": self._extract_rating_from_snippet(result.get("snippet", "")),
                "phone": self._extract_phone_from_snippet(result.get("snippet", ""))
            }
            places.append(place)
        
        return {
            "success": True,
            "search_type": "places",
            "query": query,
            "total_results": len(results),
            "search_time": 0,
            "count": len(places),
            "places": places,
            "search_engine": "Google Search (LangChain)"
        }
    
    def _format_events_results(self, query: str, results: List[Dict], max_results: int) -> Dict[str, Any]:
        """Format search results for events"""
        events = []
        
        for result in results[:max_results]:
            event = {
                "name": result.get("title", "Unknown Event"),
                "url": result.get("link", ""),
                "description": result.get("snippet", ""),
                "website": self._extract_domain(result.get("link", "")),
                "date": self._extract_date_from_snippet(result.get("snippet", "")),
                "location": self._extract_location_from_snippet(result.get("snippet", "")),
                "price": self._extract_price_from_snippet(result.get("snippet", ""))
            }
            events.append(event)
        
        return {
            "success": True,
            "search_type": "events",
            "query": query,
            "total_results": len(results),
            "search_time": 0,
            "count": len(events),
            "events": events,
            "search_engine": "Google Search (LangChain)"
        }
    
    def _format_general_results(self, query: str, results: List[Dict], max_results: int) -> Dict[str, Any]:
        """Format search results for general search"""
        formatted_results = []
        
        for result in results[:max_results]:
            formatted_result = {
                "title": result.get("title", "No title"),
                "url": result.get("link", ""),
                "description": result.get("snippet", ""),
                "website": self._extract_domain(result.get("link", ""))
            }
            formatted_results.append(formatted_result)
        
        return {
            "success": True,
            "search_type": "general",
            "query": query,
            "total_results": len(results),
            "search_time": 0,
            "count": len(formatted_results),
            "results": formatted_results,
            "search_engine": "Google Search (LangChain)"
        }
    
    def _fallback_search(self, query: str, max_results: int, search_type: str) -> Dict[str, Any]:
        """Fallback search when Google Search API is not available"""
        # Simple fallback that provides search links
        fallback_results = [{
            "title": f"Search for: {query}",
            "url": f"https://www.google.com/search?q={query.replace(' ', '+')}",
            "description": "Click to search on Google",
            "website": "google.com"
        }]
        
        # Format based on search type
        if search_type == "events":
            events = [{
                "name": f"Search for: {query}",
                "url": f"https://www.google.com/search?q={query.replace(' ', '+')}",
                "description": "Click to search on Google",
                "website": "google.com",
                "date": "",
                "location": "",
                "price": ""
            }]
            return {
                "success": True,
                "search_type": search_type,
                "query": query,
                "total_results": 1,
                "search_time": 0,
                "count": 0,  # Return 0 to trigger Milvus fallback
                "events": events,
                "search_engine": "Fallback",
                "note": "Google Search API not available. Using fallback."
            }
        else:
            return {
                "success": True,
                "search_type": search_type,
                "query": query,
                "total_results": 1,
                "search_time": 0,
                "count": 1,
                "results": fallback_results,
                "search_engine": "Fallback",
                "note": "Google Search API not available. Using fallback."
            }
    
    def _extract_domain(self, url: str) -> str:
        """Extract domain from URL"""
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            return parsed.netloc
        except:
            return ""
    
    def _extract_address_from_snippet(self, snippet: str) -> str:
        """Extract address information from snippet"""
        import re
        address_patterns = [
            r'地址[：:]\s*([^，。\n]+)',
            r'Address[：:]\s*([^，。\n]+)',
            r'([^，。\n]*香港[^，。\n]*)',
            r'([^，。\n]*中環[^，。\n]*)',
            r'([^，。\n]*銅鑼灣[^，。\n]*)',
            r'([^，。\n]*尖沙咀[^，。\n]*)'
        ]
        
        for pattern in address_patterns:
            match = re.search(pattern, snippet)
            if match:
                return match.group(1).strip()
        return ""
    
    def _extract_rating_from_snippet(self, snippet: str) -> str:
        """Extract rating information from snippet"""
        import re
        rating_patterns = [
            r'([0-9.]+)\s*分',
            r'([0-9.]+)\s*星',
            r'([0-9.]+)\s*★',
            r'Rating[：:]\s*([0-9.]+)'
        ]
        
        for pattern in rating_patterns:
            match = re.search(pattern, snippet)
            if match:
                return match.group(1)
        return ""
    
    def _extract_phone_from_snippet(self, snippet: str) -> str:
        """Extract phone number from snippet"""
        import re
        phone_patterns = [
            r'([0-9]{8})',
            r'([0-9]{4}\s*[0-9]{4})',
            r'電話[：:]\s*([0-9\s\-]+)',
            r'Tel[：:]\s*([0-9\s\-]+)'
        ]
        
        for pattern in phone_patterns:
            match = re.search(pattern, snippet)
            if match:
                return match.group(1).strip()
        return ""
    
    def _extract_date_from_snippet(self, snippet: str) -> str:
        """Extract date information from snippet"""
        import re
        date_patterns = [
            r'([0-9]{4}年[0-9]{1,2}月[0-9]{1,2}日)',
            r'([0-9]{1,2}/[0-9]{1,2}/[0-9]{4})',
            r'([0-9]{1,2}-[0-9]{1,2}-[0-9]{4})',
            r'Date[：:]\s*([^，。\n]+)',
            r'日期[：:]\s*([^，。\n]+)'
        ]
        
        for pattern in date_patterns:
            match = re.search(pattern, snippet)
            if match:
                return match.group(1).strip()
        return ""
    
    def _extract_location_from_snippet(self, snippet: str) -> str:
        """Extract location information from snippet"""
        import re
        location_patterns = [
            r'地點[：:]\s*([^，。\n]+)',
            r'Location[：:]\s*([^，。\n]+)',
            r'([^，。\n]*香港[^，。\n]*)',
            r'([^，。\n]*中環[^，。\n]*)',
            r'([^，。\n]*銅鑼灣[^，。\n]*)',
            r'([^，。\n]*尖沙咀[^，。\n]*)'
        ]
        
        for pattern in location_patterns:
            match = re.search(pattern, snippet)
            if match:
                return match.group(1).strip()
        return ""
    
    def _extract_price_from_snippet(self, snippet: str) -> str:
        """Extract price information from snippet"""
        import re
        price_patterns = [
            r'([HK$＄$][0-9,]+)',
            r'([0-9,]+)\s*元',
            r'([0-9,]+)\s*港幣',
            r'Price[：:]\s*([^，。\n]+)',
            r'價格[：:]\s*([^，。\n]+)'
        ]
        
        for pattern in price_patterns:
            match = re.search(pattern, snippet)
            if match:
                return match.group(1).strip()
        return ""


# Global search instance
_web_search = LangChainWebSearch()


@tool
def web_search_tool(query: str, max_results: int = 3, search_type: str = "general") -> str:
    """Search the web for real-time information using Google Search via LangChain
    
    IMPORTANT: This tool is optimized for searching Hong Kong places and events.
    Queries can be in English or Traditional Chinese.
    
    Args:
        query: Search query for web search (can be in English or Traditional Chinese)
        max_results: Maximum number of results to return (default: 5)
        search_type: Type of search - "places" for locations, "events" for activities, "general" for general search
    
    Returns:
        JSON string with structured search results optimized for places and events
    """
    logger.info(f"🔧 Executing web_search_tool with query: {query}")
    
    try:
        result = _web_search.search(query, max_results, search_type)
        logger.info(f"✅ web_search_tool completed successfully for query: {query}")
        return json.dumps(result, ensure_ascii=False, indent=2)
        
    except Exception as e:
        logger.error(f"❌ Error in web_search_tool: {str(e)}")
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error performing web search",
            "results": []
        }
        return json.dumps(error_result, ensure_ascii=False, indent=2)


@tool
def simple_google_search(query: str, max_results: int = 3) -> str:
    """Simple Google search using LangChain - returns raw text results
    
    Args:
        query: Search query
        max_results: Maximum number of results to return
    
    Returns:
        Raw text search results
    """
    logger.info(f"🔧 Executing simple_google_search with query: {query}")
    
    try:
        if not _web_search.search_wrapper:
            return f"Google Search API not configured. Please search manually: https://www.google.com/search?q={query.replace(' ', '+')}"
        
        # Use LangChain's simple search method
        results = _web_search.search_wrapper.run(query)
        logger.info(f"✅ simple_google_search completed successfully for query: {query}")
        return results
        
    except Exception as e:
        logger.error(f"❌ Error in simple_google_search: {str(e)}")
        return f"Error performing search: {str(e)}"
