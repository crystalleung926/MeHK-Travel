from typing import Dict, Any, List
from ..states.conversation_state import ConversationState
import logging
import json

logger = logging.getLogger(__name__)


class HumanInterventionNode:
    """Node for handling human intervention in travel planning"""
    
    def __init__(self):
        self.intervention_types = [
            'event_selection',
            'itinerary_planning',
            'preference_gathering',
            'confirmation_required'
        ]
    
    def process(self, state: ConversationState) -> ConversationState:
        """Process human intervention requirements"""
        logger.info(f"🤖 Processing human intervention for session {state.session_id}")
        
        try:
            # Check if human intervention is required
            human_intervention_required = state.context.get('human_intervention_required', False)
            tool_results = state.tool_results
            
            if not human_intervention_required:
                logger.info("No human intervention required")
                return state
            
            # Determine intervention type and create intervention data
            intervention_data = self._create_intervention_data(tool_results)
            
            # Update state with intervention information
            context_updates = {
                'intervention_required': True,
                'intervention_data': intervention_data,
                'waiting_for_user_input': True,
                'intervention_type': intervention_data.get('type', 'general'),
                'final_response': self.create_intervention_message(intervention_data)
            }
            
            logger.info(f"✅ Human intervention required: {intervention_data.get('type', 'general')}")
            return state.update(**context_updates)
            
        except Exception as e:
            logger.error(f"❌ Human intervention processing failed: {e}")
            return state.update(
                error_count=state.error_count + 1,
                error=str(e)
            )
    
    def _create_intervention_data(self, tool_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Create intervention data based on tool results"""
        intervention_data = {
            'type': 'general',
            'message': 'I need your input to help plan your trip.',
            'options': [],
            'context': {},
            'suggestions': []
        }
        
        # Analyze tool results to determine intervention type
        event_results = [r for r in tool_results if 'event' in r.get('tool_name', '')]
        place_results = [r for r in tool_results if 'place' in r.get('tool_name', '')]
        weather_results = [r for r in tool_results if 'weather' in r.get('tool_name', '')]
        
        if event_results:
            intervention_data = self._create_event_intervention(intervention_data, event_results)
        elif place_results:
            intervention_data = self._create_place_intervention(intervention_data, place_results)
        elif weather_results:
            intervention_data = self._create_weather_intervention(intervention_data, weather_results)
        else:
            intervention_data = self._create_general_intervention(intervention_data, tool_results)
        
        return intervention_data
    
    def _create_event_intervention(self, intervention_data: Dict[str, Any], event_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Create intervention data for event selection"""
        intervention_data['type'] = 'event_selection'
        intervention_data['message'] = '🎉 HERE are some events we have searched for you! Please select what you are interested in and would like to put in your plan.'
        
        # Collect all events from tool results
        all_events = []
        for result in event_results:
            try:
                # Parse the tool result content
                if isinstance(result.get('result'), str):
                    import json
                    result_data = json.loads(result['result'])
                    events = result_data.get('events', [])
                    all_events.extend(events)
            except Exception as e:
                logger.warning(f"Error parsing event result: {e}")
                continue
        
        if all_events:
            # Use event data parser to clean events
            from app.utils.event_data_parser import EventDataParser
            cleaned_events = []
            for event in all_events:
                cleaned_event = EventDataParser.clean_event_data(event)
                if cleaned_event.get('event_name') and cleaned_event['event_name'] != 'Unknown Event':
                    cleaned_events.append(cleaned_event)
            
            # Group events by type for better presentation
            grouped_events = EventDataParser.group_events_by_type(cleaned_events)
            
            intervention_data['options'] = [
                {
                    'id': f"event_{i}",
                    'type': 'event',
                    'name': event.get('event_name', 'Unknown Event'),
                    'description': event.get('description', ''),
                    'location': event.get('location', ''),
                    'date': event.get('date_start', ''),
                    'time': event.get('time', ''),
                    'price': event.get('price', ''),
                    'event_type': event.get('event_type', 'general'),
                    'url': event.get('url', ''),
                    'data': event
                }
                for i, event in enumerate(cleaned_events[:8])  # Show up to 8 events
            ]
            
            intervention_data['suggestions'] = [
                "Select the events you want to include in your itinerary",
                "Tell me if you want to see more events of a specific type",
                "Let me know your preferred times or dates",
                "Specify your budget range for events"
            ]
            
            intervention_data['context'] = {
                'total_events': len(cleaned_events),
                'event_types': list(set([event.get('event_type', '') for event in cleaned_events])),
                'locations': list(set([event.get('location', '') for event in cleaned_events if event.get('location')])),
                'grouped_events': {k: len(v) for k, v in grouped_events.items()},
                'formatted_display': EventDataParser.format_events_for_display(cleaned_events, max_events=8)
            }
            
            # Add formatted message for better presentation
            intervention_data['formatted_message'] = self._create_formatted_event_message(cleaned_events, grouped_events)
        else:
            intervention_data['message'] = 'I couldn\'t find specific events for today, but I can help you search for more options.'
            intervention_data['suggestions'] = [
                "Tell me what type of events you're interested in",
                "Specify your preferred dates",
                "Let me know your interests (music, art, food, etc.)"
            ]
        
        return intervention_data
    
    def _create_formatted_event_message(self, events: List[Dict[str, Any]], grouped_events: Dict[str, List[Dict[str, Any]]]) -> str:
        """Create a formatted message for event selection"""
        message = "🎉 **HERE are some events we have searched for you!**\n\n"
        message += "Please select what you are interested in and would like to put in your plan:\n\n"
        
        # Group events by type for better presentation
        for event_type, type_events in grouped_events.items():
            if not type_events:
                continue
                
            type_display = event_type.replace('_', ' ').title()
            message += f"## {type_display} Events ({len(type_events)})\n"
            
            for i, event in enumerate(type_events[:3], 1):  # Show max 3 per type
                message += f"**{i}. {event.get('event_name', 'Unknown Event')}**\n"
                
                details = []
                if event.get('date_start'):
                    details.append(f"📅 {event['date_start']}")
                if event.get('time'):
                    details.append(f"🕐 {event['time']}")
                if event.get('location'):
                    details.append(f"📍 {event['location']}")
                if event.get('price'):
                    details.append(f"💰 {event['price']}")
                
                if details:
                    message += f"   {', '.join(details)}\n"
                
                if event.get('description'):
                    desc = event['description'][:100] + "..." if len(event['description']) > 100 else event['description']
                    message += f"   {desc}\n"
                
                message += "\n"
            
            if len(type_events) > 3:
                message += f"   *... and {len(type_events) - 3} more {type_display.lower()} events*\n\n"
            else:
                message += "\n"
        
        message += "**What would you like to do?**\n"
        message += "• Select the events you want to include in your itinerary\n"
        message += "• Tell me if you want to see more events of a specific type\n"
        message += "• Let me know your preferred times or dates\n"
        message += "• Specify your budget range for events\n"
        
        return message
    
    def _create_place_intervention(self, intervention_data: Dict[str, Any], place_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Create intervention data for place selection"""
        intervention_data['type'] = 'place_selection'
        intervention_data['message'] = 'I found some places for you. Let me help you plan your visit.'
        
        # Collect all places
        all_places = []
        for result in place_results:
            places = result.get('structured_data', {}).get('places', [])
            all_places.extend(places)
        
        if all_places:
            intervention_data['options'] = [
                {
                    'id': f"place_{i}",
                    'type': 'place',
                    'name': place.get('name', 'Unknown Place'),
                    'description': place.get('description', ''),
                    'location': place.get('address', ''),
                    'rating': place.get('rating', ''),
                    'url': place.get('url', ''),
                    'data': place
                }
                for i, place in enumerate(all_places[:5])  # Limit to 5 places
            ]
            
            intervention_data['suggestions'] = [
                "Select places you'd like to visit",
                "Tell me your preferred areas",
                "Let me know your interests",
                "Specify your transportation preferences"
            ]
        else:
            intervention_data['message'] = 'I couldn\'t find specific places, but I can help you search for more options.'
            intervention_data['suggestions'] = [
                "Tell me what type of places you're interested in",
                "Specify your preferred areas in Hong Kong",
                "Let me know your interests"
            ]
        
        return intervention_data
    
    def _create_weather_intervention(self, intervention_data: Dict[str, Any], weather_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Create intervention data for weather-based planning"""
        intervention_data['type'] = 'weather_planning'
        intervention_data['message'] = 'I have weather information for you. Let me help you plan accordingly.'
        
        weather_data = weather_results[0].get('structured_data', {}).get('weather', {})
        location = weather_results[0].get('structured_data', {}).get('location', 'Hong Kong')
        
        intervention_data['context'] = {
            'weather': weather_data,
            'location': location
        }
        
        intervention_data['suggestions'] = [
            "Plan indoor activities if it's raining",
            "Choose appropriate clothing",
            "Consider weather for outdoor events",
            "Plan backup indoor options"
        ]
        
        return intervention_data
    
    def _create_general_intervention(self, intervention_data: Dict[str, Any], tool_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Create general intervention data"""
        intervention_data['type'] = 'general_planning'
        intervention_data['message'] = 'I have some information for you. Let me help you plan your Hong Kong trip.'
        
        intervention_data['suggestions'] = [
            "Tell me your travel dates",
            "Let me know your interests",
            "Specify your budget range",
            "Tell me your group size",
            "Let me know your transportation preferences"
        ]
        
        return intervention_data
    
    def create_intervention_message(self, intervention_data: Dict[str, Any]) -> str:
        """Create a formatted intervention message"""
        message = intervention_data.get('message', 'I need your input to help plan your trip.')
        
        if intervention_data.get('options'):
            message += "\n\n**Options available:**\n"
            for i, option in enumerate(intervention_data['options'][:5], 1):
                message += f"{i}. {option.get('name', 'Unknown')}\n"
                if option.get('description'):
                    message += f"   {option['description'][:100]}...\n"
                if option.get('location'):
                    message += f"   📍 {option['location']}\n"
                message += "\n"
        
        if intervention_data.get('suggestions'):
            message += "\n**What would you like to do?**\n"
            for suggestion in intervention_data['suggestions']:
                message += f"• {suggestion}\n"
        
        return message
