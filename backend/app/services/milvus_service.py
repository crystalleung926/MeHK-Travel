"""
Milvus Service

Service for Milvus vector database operations using the official MilvusClient.
Let the official client handle connections automatically.
"""

import os
import logging
from typing import List, Dict, Any, Optional
from pymilvus import MilvusClient, Collection, utility

logger = logging.getLogger(__name__)


class MilvusService:
    """
    Service for Milvus vector database operations using official MilvusClient.
    
    This class uses the official MilvusClient and lets it handle connections automatically.
    """
    
    def __init__(self, 
                 uri: str = None,
                 collection_name: str = None,
                 username: str = None,
                 password: str = None):
        """
        Initialize Milvus service using official MilvusClient.
        
        Args:
            uri: Milvus server URI (default: from env or 'http://milvus-standalone:19530')
            collection_name: Name of the collection to work with
            username: Username for authentication (optional)
            password: Password for authentication (optional)
        """
        # Build URI
        if uri:
            self.uri = uri
        else:
            host = os.getenv('MILVUS_HOST', 'milvus-standalone')
            port = os.getenv('MILVUS_PORT', '19530')
            self.uri = f"http://{host}:{port}"
        
        self.collection_name = collection_name or os.getenv('DEFAULT_COLLECTION_NAME', 'events')
        self.username = username or os.getenv('MILVUS_USERNAME')
        self.password = password or os.getenv('MILVUS_PASSWORD')
        
        # Initialize MilvusClient - let it handle connections
        self.client = MilvusClient(uri=self.uri)
        
    def get_collection(self) -> Optional[Collection]:
        """Get the collection object using official client."""
        try:
            if self.client.has_collection(self.collection_name):
                return self.client.get_collection(self.collection_name)
            else:
                logger.warning(f"Collection {self.collection_name} does not exist")
                return None
        except Exception as e:
            logger.error(f"Error getting collection: {str(e)}")
            return None
    
    def vector_search(self, 
                     query_vector: List[float],
                     top_k: int = 10,
                     search_params: Dict[str, Any] = None,
                     expr: str = None) -> List[Dict[str, Any]]:
        """
        Perform vector similarity search using official client.
        
        Args:
            query_vector: Query vector for similarity search
            top_k: Number of top results to return
            search_params: Search parameters for Milvus
            expr: Filter expression (optional)
            
        Returns:
            List[Dict]: List of search results with metadata
        """
        try:
            # Default search parameters
            if search_params is None:
                search_params = {"metric_type": "L2", "params": {"nprobe": 10}}
            
            # Perform vector search using official client
            results = self.client.search(
                collection_name=self.collection_name,
                data=[query_vector],
                anns_field="vector",
                search_params=search_params,
                limit=top_k,
                filter=expr if expr else "",
                output_fields=["*"]  # Output all fields
            )
            
            # Format results - include all fields dynamically
            formatted_results = []
            for hits in results:
                for hit in hits:
                    result = {
                        "id": getattr(hit, 'id', None),
                        "distance": getattr(hit, 'distance', None),
                        "score": getattr(hit, 'score', None)
                    }
                    # Add all entity fields - try different ways to access entity data
                    if hasattr(hit, 'entity') and hit.entity:
                        result.update(hit.entity)
                    elif hasattr(hit, 'fields') and hit.fields:
                        result.update(hit.fields)
                    elif hasattr(hit, '__dict__'):
                        # Try to get all attributes
                        for attr in dir(hit):
                            if not attr.startswith('_') and not callable(getattr(hit, attr)):
                                try:
                                    value = getattr(hit, attr)
                                    if value is not None and not isinstance(value, (int, float, str, bool)):
                                        result[attr] = value
                                except:
                                    pass
                    formatted_results.append(result)
            
            logger.info(f"Vector search completed, found {len(formatted_results)} results")
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error during vector search: {str(e)}")
            return []
    
    def get_collection_stats(self) -> Dict[str, Any]:
        """Get collection statistics using official client."""
        try:
            stats = self.client.get_collection_stats(self.collection_name)
            return {
                "collection_name": self.collection_name,
                "num_entities": stats.get("row_count", 0),
                "uri": self.uri
            }
        except Exception as e:
            logger.error(f"Error getting collection stats: {str(e)}")
            return {}
    
    def check_health(self) -> Dict[str, Any]:
        """
        Check health of the Milvus service using official client.
        
        Returns:
            Dict: Health check results with status and details
        """
        try:
            # Test collection access
            if not self.client.has_collection(self.collection_name):
                return {
                    "status": "unhealthy",
                    "message": "Collection does not exist",
                    "collection_name": self.collection_name,
                    "uri": self.uri
                }
            
            # Get basic stats
            stats = self.get_collection_stats()
            
            return {
                "status": "healthy",
                "message": "Milvus service is operational",
                "uri": self.uri,
                "collection_name": self.collection_name,
                "collection_stats": stats
            }
            
        except Exception as e:
            logger.error(f"Health check failed: {str(e)}")
            return {
                "status": "unhealthy",
                "message": f"Health check error: {str(e)}",
                "uri": self.uri
            }
    
    def search_by_text(self, 
                      query_text: str,
                      top_k: int = 10,
                      search_params: Dict[str, Any] = None,
                      expr: str = None) -> List[Dict[str, Any]]:
        """
        Search documents by text using LangChain and Milvus.
        
        Args:
            query_text: Text query to search for
            top_k: Number of top results to return
            search_params: Search parameters for Milvus
            expr: Filter expression (optional)
            
        Returns:
            List[Dict]: List of search results with metadata
        """
        try:
            # Use LangChain for vector search
            from langchain_community.vectorstores import Milvus
            from langchain_openai import OpenAIEmbeddings
            import os
            
            # Initialize OpenAI embeddings
            embeddings = OpenAIEmbeddings(api_key=os.getenv('OPENAI_API_KEY'))
            
            # Create Milvus vector store
            vector_store = Milvus(
                embedding_function=embeddings,
                connection_args={
                    "host": "milvus-standalone",
                    "port": "19530"
                },
                collection_name=self.collection_name
            )
            
            # Perform similarity search
            docs = vector_store.similarity_search_with_score(
                query_text, 
                k=top_k,
                expr=expr
            )
            
            # Format results - return whole event data with all fields in metadata
            formatted_results = []
            for doc, score in docs:
                # Create result with all event fields
                result = {
                    "text": doc.page_content,
                    "similarity_score": score,
                    "distance": score,
                    "metadata": {
                        **doc.metadata,
                    }
                }
                formatted_results.append(result)
            
            logger.info(f"LangChain search completed, found {len(formatted_results)} results")
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error during text search: {str(e)}")
            return []
    
    def health_check(self) -> Dict[str, Any]:
        """Alias for check_health for backward compatibility."""
        return self.check_health()
    
    def close(self):
        """Close the Milvus client connection."""
        try:
            self.client.close()
            logger.info("Milvus client connection closed")
        except Exception as e:
            logger.error(f"Error closing Milvus client: {str(e)}")
    
    def __enter__(self):
        """Context manager entry."""
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit."""
        self.close()
