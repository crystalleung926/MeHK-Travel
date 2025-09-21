"""
Event Search Service

This service provides event search operations using Milvus vector database
and can be called as a tool for event recommendations.
"""

import logging
from typing import List, Dict, Any, Optional
from .milvus_service import MilvusService
from ..utils.event_model import EventSearchQuery

logger = logging.getLogger(__name__)


class EventService:
    """Service for event search operations using Milvus."""
    
    def __init__(self, 
                 uri: str = None,
                 collection_name: str = None,
                 username: str = None,
                 password: str = None):
        """
        Initialize Event service.
        
        Args:
            uri: Milvus server URI (e.g., 'http://milvus-standalone:19530')
            collection_name: Name of the collection to work with
            username: Username for authentication (optional)
            password: Password for authentication (optional)
        """
        self.milvus_service = MilvusService(
            uri=uri,
            collection_name=collection_name or "events",
            username=username,
            password=password
        )
    
    def search_events(self, 
                     query: str,
                     top_k: int = 10,
                     filters: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """
        Search events using natural language query with optional filters.
        This is the main search function - let AI handle the search logic.
        
        Args:
            query: Natural language search query
            top_k: Number of results to return
            filters: Optional filters (location, event_type, price_range, etc.)
            
        Returns:
            List[Dict]: List of matching events
        """
        try:
            # Build filter expression
            expr = self._build_filter_expression(filters) if filters else None
            
            # Use text search directly
            results = self.milvus_service.search_by_text(
                query_text=query,
                top_k=top_k,
                expr=expr
            )
            
            # Return results directly - no need to reformat
            formatted_results = results
            
            logger.info(f"Found {len(formatted_results)} events for query: '{query}'")
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error searching events: {str(e)}")
            return []
    
    def _build_filter_expression(self, filters: Dict[str, Any]) -> str:
        """
        Build Milvus filter expression from filters.
        
        Args:
            filters: Dictionary of filters
            
        Returns:
            str: Milvus filter expression
        """
        try:
            conditions = []
            
            if filters.get("location"):
                conditions.append(f'location == "{filters["location"]}"')
            
            if filters.get("event_type"):
                conditions.append(f'event_type == "{filters["event_type"]}"')
            
            if filters.get("price_min") is not None:
                conditions.append(f'price >= {filters["price_min"]}')
            
            if filters.get("price_max") is not None:
                conditions.append(f'price <= {filters["price_max"]}')
            
            
            if filters.get("date_start"):
                conditions.append(f'date_start >= "{filters["date_start"]}"')
            
            if filters.get("date_end"):
                conditions.append(f'date_end <= "{filters["date_end"]}"')
            
            return " and ".join(conditions) if conditions else None
            
        except Exception as e:
            logger.error(f"Error building filter expression: {str(e)}")
            return None
    
    def get_events_statistics(self) -> Dict[str, Any]:
        """
        Get statistics about the events collection.
        
        Returns:
            Dict: Collection statistics
        """
        return self.milvus_service.get_collection_stats()
    
    def health_check(self) -> Dict[str, Any]:
        """
        Perform health check on the events service.
        
        Returns:
            Dict: Health check results
        """
        return self.milvus_service.health_check()
    
    def __enter__(self):
        """Context manager entry."""
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit."""
        pass
