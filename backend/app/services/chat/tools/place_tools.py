from langchain_core.tools import tool
import logging

logger = logging.getLogger(__name__)


@tool
def search_places_tool(query: str) -> str:
    """Search for places based on user query using web search
    
    IMPORTANT: This tool is optimized for searching Hong Kong places.
    Queries can be in English or Traditional Chinese.
    
    Args:
        query: Search query for places (can be in English or Traditional Chinese)
    
    Returns:
        JSON string with structured place search results
    """
    logger.info(f"🔧 Executing search_places_tool with query: {query}")
    try:
        # Use the web search tool with places search type
        from .langchain_web_tools import web_search_tool
        return web_search_tool(query, max_results=5, search_type="places")
    except Exception as e:
        logger.error(f"Error in search_places_tool: {e}")
        return f"Error searching for places: {query}"
