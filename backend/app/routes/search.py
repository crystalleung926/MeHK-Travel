from flask import Blueprint, request, jsonify
from app.services.web_search_service import WebSearchService
import logging

# Create blueprint
search_bp = Blueprint('search', __name__)

# Initialize search service
web_search_service = WebSearchService()

@search_bp.route('/api/v1/search/web', methods=['POST'])
def web_search():
    """
    Perform web search using custom search engine
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data or 'query' not in data:
            return jsonify({
                'error': 'Query parameter is required'
            }), 400
        
        query = data.get('query')
        category = data.get('category', 'general')
        location = data.get('location', 'Hong Kong')
        language = data.get('language', 'zh-CN')
        max_results = data.get('maxResults', 10)
        
        # Perform search
        results = web_search_service.search(
            query=query,
            category=category,
            location=location,
            language=language,
            max_results=max_results
        )
        
        return jsonify({
            'results': results,
            'totalResults': len(results),
            'searchTime': 0.5,  # Mock search time
            'suggestions': web_search_service.get_suggestions(query)
        })
        
    except Exception as e:
        logging.error(f"Web search error: {str(e)}")
        return jsonify({
            'error': 'Search failed',
            'message': str(e)
        }), 500

@search_bp.route('/api/v1/search/images', methods=['POST'])
def image_search():
    """
    Search for images related to the query
    """
    try:
        data = request.get_json()
        
        if not data or 'query' not in data:
            return jsonify({
                'error': 'Query parameter is required'
            }), 400
        
        query = data.get('query')
        location = data.get('location', 'Hong Kong')
        language = data.get('language', 'zh-CN')
        max_results = data.get('maxResults', 20)
        
        # Perform image search
        results = web_search_service.search_images(
            query=query,
            location=location,
            language=language,
            max_results=max_results
        )
        
        return jsonify({
            'results': results,
            'totalResults': len(results),
            'searchTime': 0.3
        })
        
    except Exception as e:
        logging.error(f"Image search error: {str(e)}")
        return jsonify({
            'error': 'Image search failed',
            'message': str(e)
        }), 500

@search_bp.route('/api/v1/search/suggestions', methods=['GET'])
def get_suggestions():
    """
    Get search suggestions based on partial query
    """
    try:
        query = request.args.get('q', '')
        
        if not query:
            return jsonify({
                'suggestions': []
            })
        
        suggestions = web_search_service.get_suggestions(query)
        
        return jsonify({
            'suggestions': suggestions
        })
        
    except Exception as e:
        logging.error(f"Suggestions error: {str(e)}")
        return jsonify({
            'error': 'Suggestions failed',
            'message': str(e)
        }), 500

@search_bp.route('/api/v1/search/local', methods=['POST'])
def local_search():
    """
    Search for local Hong Kong attractions and activities
    """
    try:
        data = request.get_json()
        
        if not data or 'query' not in data:
            return jsonify({
                'error': 'Query parameter is required'
            }), 400
        
        query = data.get('query')
        location = data.get('location', 'Hong Kong')
        category = data.get('category', 'attractions')
        language = data.get('language', 'zh-CN')
        max_results = data.get('maxResults', 15)
        
        # Perform local search
        results = web_search_service.search_local(
            query=query,
            location=location,
            category=category,
            language=language,
            max_results=max_results
        )
        
        return jsonify({
            'results': results,
            'totalResults': len(results),
            'searchTime': 0.4
        })
        
    except Exception as e:
        logging.error(f"Local search error: {str(e)}")
        return jsonify({
            'error': 'Local search failed',
            'message': str(e)
        }), 500


