from typing import Dict, Any, AsyncGenerator, List
from ..states.conversation_state import ConversationState
import logging
import json

logger = logging.getLogger(__name__)


class StreamingResponseNode:
    """Node for handling streaming responses with tool results"""
    
    def __init__(self):
        self.streaming_chunks = []
    
    def process(self, state: ConversationState) -> ConversationState:
        """Process streaming response with tool results"""
        logger.info(f"📡 Processing streaming response for session {state.session_id}")
        
        try:
            # Check if we have tool results to stream
            tool_results = state.tool_results
            human_intervention_required = state.context.get('human_intervention_required', False)
            
            if not tool_results:
                logger.info("No tool results to stream")
                return state
            
            # Generate streaming response based on tool results
            streaming_response = self._generate_streaming_response(tool_results, human_intervention_required)
            
            # Update state with streaming data
            context_updates = {
                'streaming_response': streaming_response,
                'streaming_complete': True,
                'streaming_chunks': self.streaming_chunks
            }
            
            logger.info(f"✅ Generated streaming response with {len(self.streaming_chunks)} chunks")
            return state.update(**context_updates)
            
        except Exception as e:
            logger.error(f"❌ Streaming response processing failed: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
    
    def _generate_streaming_response(self, tool_results: List[Dict[str, Any]], human_intervention_required: bool) -> str:
        """Generate a streaming response based on tool results"""
        self.streaming_chunks = []
        
        # Start with a general response
        self.streaming_chunks.append({
            'type': 'text',
            'content': 'I\'ve found some information for you:\n\n',
            'timestamp': self._get_timestamp()
        })
        
        # Process each tool result
        for i, result in enumerate(tool_results):
            self._stream_tool_result(result, i + 1)
        
        # Add human intervention message if needed
        if human_intervention_required:
            self._stream_human_intervention_message()
        
        # Add closing message
        self.streaming_chunks.append({
            'type': 'text',
            'content': '\n\nHow can I help you plan your Hong Kong trip?',
            'timestamp': self._get_timestamp()
        })
        
        # Combine all chunks into final response
        return ''.join([chunk['content'] for chunk in self.streaming_chunks])
    
    def _stream_tool_result(self, result: Dict[str, Any], index: int):
        """Stream a specific tool result"""
        tool_name = result.get('tool_name', 'Unknown Tool')
        summary = result.get('summary', '')
        structured_data = result.get('structured_data', {})
        
        # Add tool result header
        self.streaming_chunks.append({
            'type': 'text',
            'content': f"**{self._format_tool_name(tool_name)}**\n",
            'timestamp': self._get_timestamp()
        })
        
        # Add summary
        if summary:
            self.streaming_chunks.append({
                'type': 'text',
                'content': f"{summary}\n",
                'timestamp': self._get_timestamp()
            })
        
        # Add detailed information based on tool type
        if 'event' in tool_name:
            self._stream_event_details(structured_data)
        elif 'place' in tool_name:
            self._stream_place_details(structured_data)
        elif 'weather' in tool_name:
            self._stream_weather_details(structured_data)
        elif 'itinerary' in tool_name or 'trip_plan' in tool_name or tool_name == 'create_multi_day_trip_plan':
            # Stream a compact summary line; cards are handled by EventResponseParser on the frontend
            plan_days = structured_data.get('days', []) or structured_data.get('plan', {}).get('days', [])
            if plan_days:
                self.streaming_chunks.append({
                    'type': 'text',
                    'content': f"Planned {len(plan_days)} day(s) itinerary.\n",
                    'timestamp': self._get_timestamp()
                })
        
        # Add recommendations
        recommendations = result.get('recommendations', [])
        if recommendations:
            self.streaming_chunks.append({
                'type': 'text',
                'content': f"💡 {recommendations[0]}\n",
                'timestamp': self._get_timestamp()
            })
        
        self.streaming_chunks.append({
            'type': 'text',
            'content': '\n',
            'timestamp': self._get_timestamp()
        })
    
    def _stream_event_details(self, structured_data: Dict[str, Any]):
        """Stream event details"""
        events = structured_data.get('events', [])
        query = structured_data.get('query', '')
        event_type = structured_data.get('event_type', '')
        date = structured_data.get('date', '')
        
        if events:
            for i, event in enumerate(events[:3], 1):  # Show first 3 events
                event_name = event.get('event_name', 'Unknown Event')
                location = event.get('location', '')
                url = event.get('url', '')
                description = event.get('description', '')
                
                self.streaming_chunks.append({
                    'type': 'event',
                    'content': f"{i}. **{event_name}**\n",
                    'timestamp': self._get_timestamp(),
                    'data': {
                        'event_name': event_name,
                        'location': location,
                        'url': url,
                        'description': description
                    }
                })
                
                if location:
                    self.streaming_chunks.append({
                        'type': 'text',
                        'content': f"   📍 {location}\n",
                        'timestamp': self._get_timestamp()
                    })
                
                if description and len(description) > 50:
                    self.streaming_chunks.append({
                        'type': 'text',
                        'content': f"   📝 {description[:100]}...\n",
                        'timestamp': self._get_timestamp()
                    })
                
                if url and not url.startswith('https://www.google.com/search'):
                    self.streaming_chunks.append({
                        'type': 'link',
                        'content': f"   🔗 [More Info]({url})\n",
                        'timestamp': self._get_timestamp(),
                        'data': {'url': url}
                    })
                
                self.streaming_chunks.append({
                    'type': 'text',
                    'content': '\n',
                    'timestamp': self._get_timestamp()
                })
        else:
            self.streaming_chunks.append({
                'type': 'text',
                'content': "No specific events found, but I can help you search for more options.\n",
                'timestamp': self._get_timestamp()
            })
    
    def _stream_place_details(self, structured_data: Dict[str, Any]):
        """Stream place details"""
        places = structured_data.get('places', [])
        
        if places:
            for i, place in enumerate(places[:3], 1):  # Show first 3 places
                place_name = place.get('name', 'Unknown Place')
                location = place.get('address', '')
                url = place.get('url', '')
                description = place.get('description', '')
                
                self.streaming_chunks.append({
                    'type': 'place',
                    'content': f"{i}. **{place_name}**\n",
                    'timestamp': self._get_timestamp(),
                    'data': {
                        'place_name': place_name,
                        'location': location,
                        'url': url,
                        'description': description
                    }
                })
                
                if location:
                    self.streaming_chunks.append({
                        'type': 'text',
                        'content': f"   📍 {location}\n",
                        'timestamp': self._get_timestamp()
                    })
                
                if description:
                    self.streaming_chunks.append({
                        'type': 'text',
                        'content': f"   📝 {description[:100]}...\n",
                        'timestamp': self._get_timestamp()
                    })
                
                self.streaming_chunks.append({
                    'type': 'text',
                    'content': '\n',
                    'timestamp': self._get_timestamp()
                })
    
    def _stream_weather_details(self, structured_data: Dict[str, Any]):
        """Stream weather details"""
        weather = structured_data.get('weather', {})
        location = structured_data.get('location', 'Hong Kong')
        
        if weather:
            temp = weather.get('temperature', 'N/A')
            condition = weather.get('condition', 'N/A')
            humidity = weather.get('humidity', 'N/A')
            
            self.streaming_chunks.append({
                'type': 'weather',
                'content': f"🌤️ **Weather in {location}**\n",
                'timestamp': self._get_timestamp(),
                'data': {
                    'location': location,
                    'temperature': temp,
                    'condition': condition,
                    'humidity': humidity
                }
            })
            
            self.streaming_chunks.append({
                'type': 'text',
                'content': f"   🌡️ Temperature: {temp}°C\n",
                'timestamp': self._get_timestamp()
            })
            
            self.streaming_chunks.append({
                'type': 'text',
                'content': f"   ☁️ Condition: {condition}\n",
                'timestamp': self._get_timestamp()
            })
            
            if humidity != 'N/A':
                self.streaming_chunks.append({
                    'type': 'text',
                    'content': f"   💧 Humidity: {humidity}%\n",
                    'timestamp': self._get_timestamp()
                })
    
    def _stream_human_intervention_message(self):
        """Stream human intervention message"""
        self.streaming_chunks.append({
            'type': 'human_intervention',
            'content': "\n🤖 **I need your input to help plan your trip:**\n\n",
            'timestamp': self._get_timestamp()
        })
        
        self.streaming_chunks.append({
            'type': 'text',
            'content': "Would you like me to:\n",
            'timestamp': self._get_timestamp()
        })
        
        self.streaming_chunks.append({
            'type': 'text',
            'content': "• Help you select specific events for your itinerary?\n",
            'timestamp': self._get_timestamp()
        })
        
        self.streaming_chunks.append({
            'type': 'text',
            'content': "• Find nearby restaurants and attractions?\n",
            'timestamp': self._get_timestamp()
        })
        
        self.streaming_chunks.append({
            'type': 'text',
            'content': "• Plan transportation between locations?\n",
            'timestamp': self._get_timestamp()
        })
        
        self.streaming_chunks.append({
            'type': 'text',
            'content': "• Create a detailed day-by-day itinerary?\n\n",
            'timestamp': self._get_timestamp()
        })
    
    def _format_tool_name(self, tool_name: str) -> str:
        """Format tool name for display"""
        name_mapping = {
            'search_hk_events_tool': '🎭 Events & Activities',
            'search_events_by_description_tool': '🔍 Event Search',
            'search_places_around_location_tool': '📍 Places & Attractions',
            'get_weather_tool': '🌤️ Weather Information'
        }
        return name_mapping.get(tool_name, tool_name.replace('_', ' ').title())
    
    def _get_timestamp(self) -> str:
        """Get current timestamp"""
        import datetime
        return datetime.datetime.now().isoformat()
    
    def get_streaming_chunks(self) -> List[Dict[str, Any]]:
        """Get the streaming chunks for real-time streaming"""
        return self.streaming_chunks
