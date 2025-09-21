from flask import Blueprint, request, current_app
from app.models.response import FlaskResponse
import requests
import os
import logging

logger = logging.getLogger(__name__)
places_bp = Blueprint('places', __name__)

# Get Google Places API key from environment
GOOGLE_API_KEY = os.getenv('GOOGLE_API_KEY')

@places_bp.route('/search', methods=['GET'])
def search_places():
    """
    Search for places using Google Places API
    """
    try:
        if not GOOGLE_API_KEY:
            return FlaskResponse.error("Google Places API key not configured", 500)
        
        query = request.args.get('query', '').strip()
        location = request.args.get('location', 'Hong Kong')
        
        if not query:
            return FlaskResponse.error("Query parameter is required", 400)
        
        # Call Google Places API
        url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
        params = {
            'query': query,
            'location': location,
            'key': GOOGLE_API_KEY,
            'fields': 'place_id,name,formatted_address,geometry,types,rating,price_level,photos'
        }
        
        response = requests.get(url, params=params, timeout=10)
        
        if response.status_code != 200:
            logger.error(f"Google Places API error: {response.status_code}")
            return FlaskResponse.error("Failed to search places", 500)
        
        data = response.json()
        
        if data.get('status') != 'OK':
            logger.error(f"Google Places API status: {data.get('status')}")
            return FlaskResponse.error(f"Places API error: {data.get('status')}", 500)
        
        # Format results
        places = []
        for place in data.get('results', []):
            formatted_place = {
                'place_id': place.get('place_id'),
                'name': place.get('name'),
                'formatted_address': place.get('formatted_address'),
                'geometry': place.get('geometry'),
                'types': place.get('types', []),
                'rating': place.get('rating'),
                'price_level': place.get('price_level'),
                'photos': place.get('photos', [])
            }
            places.append(formatted_place)
        
        return FlaskResponse.success(
            data={
                'places': places,
                'total': len(places)
            },
            message="Places retrieved successfully"
        )
        
    except requests.exceptions.Timeout:
        logger.error("Google Places API timeout")
        return FlaskResponse.error("Search request timed out", 504)
    except requests.exceptions.RequestException as e:
        logger.error(f"Google Places API request error: {e}")
        return FlaskResponse.error("Failed to connect to places service", 500)
    except Exception as e:
        logger.error(f"Search places error: {e}")
        return FlaskResponse.error(f"Search failed: {str(e)}", 500)

@places_bp.route('/details/<place_id>', methods=['GET'])
def get_place_details(place_id):
    """
    Get detailed information about a specific place
    """
    try:
        if not GOOGLE_API_KEY:
            return FlaskResponse.error("Google Places API key not configured", 500)
        
        if not place_id:
            return FlaskResponse.error("Place ID is required", 400)
        
        # Call Google Places Details API
        url = f"https://maps.googleapis.com/maps/api/place/details/json"
        params = {
            'place_id': place_id,
            'key': GOOGLE_API_KEY,
            'fields': 'place_id,name,formatted_address,geometry,types,rating,price_level,photos,opening_hours,website,formatted_phone_number'
        }
        
        response = requests.get(url, params=params, timeout=10)
        
        if response.status_code != 200:
            logger.error(f"Google Places Details API error: {response.status_code}")
            return FlaskResponse.error("Failed to get place details", 500)
        
        data = response.json()
        
        if data.get('status') != 'OK':
            logger.error(f"Google Places Details API status: {data.get('status')}")
            return FlaskResponse.error(f"Places Details API error: {data.get('status')}", 500)
        
        place = data.get('result', {})
        formatted_place = {
            'place_id': place.get('place_id'),
            'name': place.get('name'),
            'formatted_address': place.get('formatted_address'),
            'geometry': place.get('geometry'),
            'types': place.get('types', []),
            'rating': place.get('rating'),
            'price_level': place.get('price_level'),
            'photos': place.get('photos', []),
            'opening_hours': place.get('opening_hours'),
            'website': place.get('website'),
            'formatted_phone_number': place.get('formatted_phone_number')
        }
        
        return FlaskResponse.success(
            data=formatted_place,
            message="Place details retrieved successfully"
        )
        
    except requests.exceptions.Timeout:
        logger.error("Google Places Details API timeout")
        return FlaskResponse.error("Details request timed out", 504)
    except requests.exceptions.RequestException as e:
        logger.error(f"Google Places Details API request error: {e}")
        return FlaskResponse.error("Failed to connect to places service", 500)
    except Exception as e:
        logger.error(f"Get place details error: {e}")
        return FlaskResponse.error(f"Failed to get place details: {str(e)}", 500)

@places_bp.route('/health', methods=['GET'])
def health_check():
    """
    Check if Places API is properly configured
    """
    try:
        has_api_key = bool(GOOGLE_API_KEY)
        
        return FlaskResponse.success(
            data={
                'api_configured': has_api_key,
                'api_key_present': has_api_key
            },
            message="Places API health check completed"
        )
    except Exception as e:
        logger.error(f"Places health check error: {e}")
        return FlaskResponse.error(f"Health check failed: {str(e)}", 500)
