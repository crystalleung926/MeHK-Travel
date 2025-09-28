from typing import Dict, Any, List
from ..states.conversation_state import ConversationState
import logging
import json

logger = logging.getLogger(__name__)


class ToolResultProcessorNode:
    """Node for processing tool results and extracting structured data"""
    
    def __init__(self):
        self.supported_tools = [
            'search_hk_events_tool',
            'search_events_by_description_tool', 
            'search_places_around_location_tool',
            'search_nearby_facilities_tool',  # Add Google Places API tool
            'get_weather_tool'
        ]
    
    def process(self, state: ConversationState) -> ConversationState:
        """Process tool results and extract structured data"""
        logger.info(f"🔧 Processing tool results for session {state.session_id}")
        
        try:
            # Get the last AI message which should contain tool calls
            last_message = None
            for msg in reversed(state.messages):
                if hasattr(msg, 'tool_calls') and msg.tool_calls:
                    last_message = msg
                    break
            
            if not last_message or not last_message.tool_calls:
                logger.info("No tool calls found in recent messages")
                return state
            
            # Process each tool call result
            processed_results = []
            human_intervention_required = False
            
            for tool_call in last_message.tool_calls:
                tool_name = tool_call.get('name', '')
                tool_args = tool_call.get('args', {})
                
                logger.info(f"Processing tool: {tool_name}")
                
                # Find the corresponding tool result message
                tool_result = self._find_tool_result(state, tool_call.get('id', ''))
                
                if tool_result:
                    processed_result = self._process_tool_result(tool_name, tool_result, tool_args)
                    processed_results.append(processed_result)
                    
                    # Check if human intervention is required
                    if processed_result.get('human_intervention_required', False):
                        human_intervention_required = True
                else:
                    logger.warning(f"No tool result found for {tool_name}")
            
            # Update state with processed results
            context_updates = {
                'tool_results': processed_results,
                'human_intervention_required': human_intervention_required,
                'last_tool_processed': True
            }
            
            logger.info(f"✅ Processed {len(processed_results)} tool results")
            if human_intervention_required:
                logger.info("🤖 Human intervention required for travel planning")
            
            return state.update(**context_updates)
            
        except Exception as e:
            logger.error(f"❌ Tool result processing failed: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
    
    def _find_tool_result(self, state: ConversationState, tool_call_id: str) -> str:
        """Find the tool result message for a specific tool call"""
        for msg in state.messages:
            if hasattr(msg, 'tool_call_id') and msg.tool_call_id == tool_call_id:
                return msg.content
        return None
    
    def _process_tool_result(self, tool_name: str, tool_result: str, tool_args: Dict[str, Any]) -> Dict[str, Any]:
        """Process a specific tool result and extract structured data"""
        try:
            # Parse JSON result
            result_data = json.loads(tool_result)
            
            # Create base processed result
            processed = {
                'tool_name': tool_name,
                'tool_args': tool_args,
                'success': result_data.get('success', False),
                'raw_result': result_data,
                'human_intervention_required': False,
                'structured_data': {},
                'summary': '',
                'recommendations': []
            }
            
            # Process based on tool type
            if 'event' in tool_name:
                processed = self._process_event_tool_result(processed, result_data)
            elif 'place' in tool_name:
                processed = self._process_place_tool_result(processed, result_data)
            elif 'weather' in tool_name:
                processed = self._process_weather_tool_result(processed, result_data)
            else:
                processed = self._process_generic_tool_result(processed, result_data)
            
            return processed
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse tool result JSON: {e}")
            return {
                'tool_name': tool_name,
                'tool_args': tool_args,
                'success': False,
                'raw_result': tool_result,
                'error': 'Failed to parse JSON result',
                'human_intervention_required': True
            }
    
    def _process_event_tool_result(self, processed: Dict[str, Any], result_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process event tool results"""
        events = result_data.get('events', [])
        
        processed['structured_data'] = {
            'events': events,
            'count': result_data.get('count', 0),
            'query': result_data.get('query', ''),
            'event_type': result_data.get('event_type', ''),
            'date': result_data.get('date', ''),
            'source': result_data.get('source', '')
        }
        
        processed['human_intervention_required'] = result_data.get('human_intervention_required', False)
        
        # Create summary
        if events:
            event_names = [event.get('event_name', 'Unknown') for event in events[:3]]
            processed['summary'] = f"Found {len(events)} events: {', '.join(event_names)}"
        else:
            processed['summary'] = "No specific events found, but search guidance provided"
        
        # Add recommendations
        if result_data.get('recommendation'):
            processed['recommendations'].append(result_data['recommendation'])
        
        return processed
    
    def _process_place_tool_result(self, processed: Dict[str, Any], result_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process place tool results"""
        places = result_data.get('places', [])
        
        processed['structured_data'] = {
            'places': places,
            'count': result_data.get('count', 0),
            'query': result_data.get('query', ''),
            'source': result_data.get('source', '')
        }
        
        # Create summary
        if places:
            place_names = [place.get('name', 'Unknown') for place in places[:3]]
            processed['summary'] = f"Found {len(places)} places: {', '.join(place_names)}"
        else:
            processed['summary'] = "No specific places found"
        
        return processed
    
    def _process_weather_tool_result(self, processed: Dict[str, Any], result_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process weather tool results"""
        weather_data = result_data.get('weather', {})
        
        processed['structured_data'] = {
            'weather': weather_data,
            'location': result_data.get('location', ''),
            'date': result_data.get('date', ''),
            'source': result_data.get('source', '')
        }
        
        # Create summary
        if weather_data:
            temp = weather_data.get('temperature', 'N/A')
            condition = weather_data.get('condition', 'N/A')
            processed['summary'] = f"Weather: {temp}°C, {condition}"
        else:
            processed['summary'] = "Weather data not available"
        
        return processed
    
    def _process_generic_tool_result(self, processed: Dict[str, Any], result_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process generic tool results"""
        processed['structured_data'] = result_data
        processed['summary'] = f"Tool {processed['tool_name']} completed"
        return processed


