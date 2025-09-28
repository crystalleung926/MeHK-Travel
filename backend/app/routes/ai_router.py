"""
AI Router Blueprint
Handles AI-powered navigation and location-based assistance
"""

from flask import Blueprint, request, Response, jsonify, make_response
import logging
import json
from ..controllers.voice_graph_controller import VoiceGraphController
from ..clients.google_client import GoogleClient

logger = logging.getLogger(__name__)

# Create blueprint
ai_router_bp = Blueprint('ai_router', __name__, url_prefix='/api/v1/ai-router')

# Initialize controller
voice_controller = VoiceGraphController()

@ai_router_bp.route('/stream-text', methods=['POST'])
def stream_text_router():
    """
    Stream text input for AI Router - location-based assistance
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        text = data.get('text', '').strip()
        user_id = data.get('user_id', 'anonymous')
        session_id = data.get('session_id', 'default')
        user_location = data.get('user_location')
        
        if not text:
            return jsonify({'error': 'Text input is required'}), 400
        
        logger.info(f"AI Router: Processing text input from user {user_id}, session {session_id}")
        logger.info(f"AI Router: Input text: {text[:100]}...")
        
        def generate_response():
            try:
                # Process text input with AI Router workflow
                for chunk in voice_controller.process_text_input_stream(
                    text=text,
                    user_id=user_id,
                    session_id=session_id,
                    user_location=user_location,
                    workflow_type="router"  # Use AI Router system message and tools
                ):
                    yield f"data: {json.dumps(chunk)}\n\n"
                    
            except Exception as e:
                logger.error(f"AI Router: Error in generate_response: {e}")
                error_response = {
                    'type': 'error',
                    'message': f'AI Router processing failed: {str(e)}',
                    'error': str(e)
                }
                yield f"data: {json.dumps(error_response)}\n\n"
        
        return Response(
            generate_response(),
            mimetype='text/plain',
            headers={
                'Cache-Control': 'no-cache',
                'Content-Type': 'text/plain; charset=utf-8'
            }
        )
        
    except Exception as e:
        logger.error(f"AI Router: Error in stream_text_router: {e}")
        return jsonify({'error': f'AI Router failed: {str(e)}'}), 500

@ai_router_bp.route('/tts', methods=['POST'])
def text_to_speech():
    """
    Convert text to speech using Google Cloud Text-to-Speech and return MP3 audio.
    Body: { "text": string, "language_code": string? }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400

        text = (data.get('text') or '').strip()
        language_code = data.get('language_code') or 'en-US'

        if not text:
            return jsonify({'error': 'Text input is required'}), 400

        client = GoogleClient()
        audio_bytes = client.text_to_speech(text=text, language_code=language_code)

        if not audio_bytes:
            return jsonify({'error': 'Failed to synthesize speech'}), 500

        response = make_response(audio_bytes)
        response.headers['Content-Type'] = 'audio/mpeg'
        response.headers['Content-Disposition'] = 'inline; filename="response.mp3"'
        response.headers['Cache-Control'] = 'no-store'
        return response
    except Exception as e:
        logging.getLogger(__name__).error(f"AI Router TTS error: {e}")
        return jsonify({'error': f'Text-to-Speech failed: {str(e)}'}), 500

@ai_router_bp.route('/get-location-assistance', methods=['POST'])
def get_location_assistance():
    """
    Get location-based assistance (nearest MTR, restaurants, etc.)
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        user_location = data.get('user_location')
        assistance_type = data.get('assistance_type', 'general')  # mtr, restaurant, hospital, etc.
        radius = data.get('radius', 1000)  # meters
        
        if not user_location:
            return jsonify({'error': 'User location is required'}), 400
        
        logger.info(f"AI Router: Getting {assistance_type} assistance near {user_location}")
        
        # This would integrate with your existing tools
        # For now, return a structured response
        response = {
            'success': True,
            'user_location': user_location,
            'assistance_type': assistance_type,
            'radius': radius,
            'message': f'Finding nearest {assistance_type} near your location...',
            'suggestions': []
        }
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"AI Router: Error in get_location_assistance: {e}")
        return jsonify({'error': f'Location assistance failed: {str(e)}'}), 500

@ai_router_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for AI Router"""
    return jsonify({
        'status': 'healthy',
        'service': 'AI Router',
        'version': '1.0.0'
    })

# Error handlers
@ai_router_bp.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'AI Router endpoint not found'}), 404

@ai_router_bp.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'AI Router internal server error'}), 500

