from flask import Blueprint, request, current_app, Response
from werkzeug.utils import secure_filename
import os
import uuid
import asyncio
import json

from datetime import datetime
from app.controllers.voice_graph_controller import VoiceGraphController
from app.clients.google_client import GoogleClient
from app.models.response import FlaskResponse
import logging
logger = logging.getLogger(__name__)

chat_bp = Blueprint('chat', __name__)

# Initialize voice graph controller
voice_controller = VoiceGraphController()

# Configure upload settings - WebM is recommended for frontend recording
ALLOWED_EXTENSIONS = {'webm', 'wav', 'mp3', 'm4a', 'ogg', 'flac'}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB max file size

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def validate_audio_file(file):
    """Validate uploaded audio file"""
    if not file or file.filename == '':
        return False, "No file selected"
    
    if not allowed_file(file.filename):
        return False, f"File type not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}"
    
    # Check file size
    file.seek(0, 2)  # Seek to end
    file_size = file.tell()
    file.seek(0)  # Reset to beginning
    
    if file_size > MAX_FILE_SIZE:
        return False, f"File too large. Maximum size: {MAX_FILE_SIZE // (1024*1024)}MB"
    
    return True, "Valid file"



# Chat API - Only two essential endpoints: text-to-llm and voice-to-llm

@chat_bp.route('/stream-text-llm', methods=['POST'])
def stream_text_llm():
    """Stream LLM response for text input"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return FlaskResponse.error('No text provided', 400)
        
        text = data.get('text', '')
        session_id = data.get('session_id', str(uuid.uuid4()))
        user_id = data.get('user_id', 'public')
        
        if not text.strip():
            return FlaskResponse.error('Empty text provided', 400)
        
        logger.info(f"Streaming LLM response for text: '{text[:50]}...'")
        
        def generate():
            """Generator function for streaming LLM response"""
            try:
                for chunk in voice_controller.process_text_input_stream(text, session_id, user_id, workflow_type="planner"):
                    # Simple text streaming - no JSON wrapping needed
                    # Format as Server-Sent Event
                    yield f"data: {json.dumps(chunk)}\n\n"    
            except Exception as err:
                error_data = {
                    "type": "error",
                    "message": str(err)
                }
                yield f"data: {json.dumps(error_data)}\n\n"
        
        response = Response(generate(), mimetype="text/event-stream")
        response.headers['Cache-Control'] = 'no-cache'
        response.headers['X-Accel-Buffering'] = 'no'
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
        return response
        
    except Exception as e:
        logger.error(f"Stream text LLM error: {e}")
        return FlaskResponse.internal_error(f'Stream text LLM failed: {str(e)}')


@chat_bp.route('/process-intervention', methods=['POST'])
def process_intervention():
    """Process human intervention response (e.g., event selections)"""
    try:
        data = request.get_json()
        if not data:
            return FlaskResponse.error('No data provided', 400)
        
        # Extract required fields
        session_id = data.get('session_id')
        user_id = data.get('user_id', 'public')
        intervention_type = data.get('intervention_type', 'general')
        selected_data = data.get('selected_data', {})
        
        if not session_id:
            return FlaskResponse.error('Session ID is required', 400)
        
        logger.info(f"Processing intervention: {intervention_type} for session {session_id}")
        
        # Process based on intervention type
        if intervention_type == 'event_selection':
            return _process_event_selection(session_id, user_id, selected_data)
        elif intervention_type == 'place_selection':
            return _process_place_selection(session_id, user_id, selected_data)
        else:
            return _process_general_intervention(session_id, user_id, selected_data)
            
    except Exception as e:
        logger.error(f"Process intervention error: {e}")
        return FlaskResponse.internal_error(f'Process intervention failed: {str(e)}')


def _process_event_selection(session_id: str, user_id: str, selected_data: dict):
    """Process event selection intervention"""
    try:
        selected_event_ids = selected_data.get('selected_event_ids', [])
        additional_preferences = selected_data.get('additional_preferences', '')
        
        if not selected_event_ids:
            return FlaskResponse.error('No events selected', 400)
        
        # Create a new conversation state with the user's selections
        from app.services.chat.states.conversation_state import ConversationState
        from app.services.chat.tools.event_selection_tool import select_events_tool
        
        # Process the selections using the tool
        selection_result = select_events_tool.invoke({
            'selected_event_ids': ','.join(selected_event_ids),
            'additional_preferences': additional_preferences
        })
        
        # Parse the result
        import json
        result_data = json.loads(selection_result)
        
        if result_data.get('success'):
            # Continue the conversation with the AI
            # This would typically involve continuing the LangGraph workflow
            response_message = f"Great! I've noted your {len(selected_event_ids)} event selection(s). Let me create a personalized itinerary for you."
            
            return FlaskResponse.success({
                'message': response_message,
                'selected_events': selected_event_ids,
                'total_selected': len(selected_event_ids),
                'preferences': additional_preferences,
                'next_steps': [
                    'Create detailed itinerary with selected events',
                    'Add transportation between locations', 
                    'Include dining recommendations',
                    'Suggest optimal timing and scheduling'
                ]
            })
        else:
            return FlaskResponse.error(result_data.get('message', 'Failed to process event selection'))
            
    except Exception as e:
        logger.error(f"Event selection processing error: {e}")
        return FlaskResponse.internal_error(f'Event selection processing failed: {str(e)}')


def _process_place_selection(session_id: str, user_id: str, selected_data: dict):
    """Process place selection intervention"""
    try:
        selected_place_ids = selected_data.get('selected_place_ids', [])
        additional_preferences = selected_data.get('additional_preferences', '')
        
        if not selected_place_ids:
            return FlaskResponse.error('No places selected', 400)
        
        response_message = f"Great! I've noted your {len(selected_place_ids)} place selection(s). Let me create a personalized itinerary for you."
        
        return FlaskResponse.success({
            'message': response_message,
            'selected_places': selected_place_ids,
            'total_selected': len(selected_place_ids),
            'preferences': additional_preferences
        })
        
    except Exception as e:
        logger.error(f"Place selection processing error: {e}")
        return FlaskResponse.internal_error(f'Place selection processing failed: {str(e)}')


def _process_general_intervention(session_id: str, user_id: str, selected_data: dict):
    """Process general intervention"""
    try:
        user_input = selected_data.get('user_input', '')
        
        if not user_input:
            return FlaskResponse.error('No user input provided', 400)
        
        response_message = "Thank you for your input. Let me help you with that."
        
        return FlaskResponse.success({
            'message': response_message,
            'user_input': user_input
        })
        
    except Exception as e:
        logger.error(f"General intervention processing error: {e}")
        return FlaskResponse.internal_error(f'General intervention processing failed: {str(e)}')

