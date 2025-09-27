import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import EventCard, { type EventData } from './EventCard';
import PlaceCard from '../map/PlaceCard';
import { type Place } from '../../types/Place';

interface EventResponseParserProps {
  content: string;
  metadata?: any;
  onAddToSchedule?: (event: EventData) => void;
  onAddToList?: (event: EventData) => void;
  onAddManyToSchedule?: (events: EventData[]) => void;
  onEventSelection?: (events: EventData[], selectionPrompt: string) => void;
  onEditEvent?: (event: EventData) => void;
  onDeleteEvent?: (event: EventData) => void;
  onMapControl?: (action: string, data: any) => void;
  onCenterMap?: (position: { lat: number; lng: number }) => void;
  onAddPlaceToEvents?: (place: Place) => void;
}

const EventResponseParser: React.FC<EventResponseParserProps> = ({
  content,
  metadata,
  onAddToSchedule,
  onAddToList,
  onAddManyToSchedule,
  onEventSelection,
  onEditEvent,
  onDeleteEvent,
  onMapControl,
  onCenterMap,
  onAddPlaceToEvents
}) => {
  const parseEventFromContent = (content: string): EventData | null => {
    try {
      console.log('🔍 EventResponseParser: parseEventFromContent called with:', { content: content.substring(0, 100), metadata });
      
      // PRIORITY 1: Check if we have structured event data in metadata
      if (metadata && metadata.hasStructuredEvent && metadata.eventData) {
        console.log('🎯 Using structured event data from metadata:', metadata.eventData);
        return metadata.eventData as EventData;
      }
      
      // PRIORITY 2: Check if metadata contains events array in state_data
      if (metadata && metadata.state_data && metadata.state_data.events && metadata.state_data.events.length > 0) {
        console.log('🎯 Using event data from state_data.events:', metadata.state_data.events[0]);
        return metadata.state_data.events[0] as EventData;
      }
      
      // PRIORITY 3: Check if metadata contains event data in state_data.event_data
      if (metadata && metadata.state_data && metadata.state_data.event_data) {
        console.log('🎯 Using event data from state_data.event_data:', metadata.state_data.event_data);
        return metadata.state_data.event_data as EventData;
      }
      
      // PRIORITY 4: Check if metadata contains event data in tool results
      if (metadata && metadata.state_data && metadata.state_data.tool_results) {
        const toolResults = metadata.state_data.tool_results;
        for (const result of toolResults) {
          if (result.tool_name === 'create_event_tool') {
            // Check both result.event_data and raw_result.event_data
            if (result.result && result.result.event_data) {
              console.log('🎯 Using event data from tool result.result:', result.result.event_data);
              return result.result.event_data as EventData;
            }
            if (result.raw_result && result.raw_result.event_data) {
              console.log('🎯 Using event data from tool result.raw_result:', result.raw_result.event_data);
              return result.raw_result.event_data as EventData;
            }
          }
        }
      }
      
      // FALLBACK: Only parse text if no metadata is available
      console.log('⚠️ No structured metadata found, falling back to text parsing');
      
      // Try to parse as JSON first
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        const data = JSON.parse(jsonStr);
        
        // Check if it's an event creation response
        if (data.success && data.event_data) {
          return data.event_data as EventData;
        }
        
        // Check if it's an interactive completion response
        if (data.success && data.event_data && data.interactive_completion) {
          return data.event_data as EventData;
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing event from content:', error);
      return null;
    }
  };

  // Parse user events list - metadata first approach
  const parseUserEventsFromContent = (content: string): EventData[] => {
    try {
      // PRIORITY 1: Check metadata for user events
      if (metadata && metadata.state_data && metadata.state_data.tool_results) {
        const toolResults = metadata.state_data.tool_results;
        for (const result of toolResults) {
          if (result.tool_name === 'get_user_events_list_tool' && result.result && result.result.events) {
            console.log('🎯 Using user events from tool result metadata:', result.result.events);
            return normalizeEvents(result.result.events);
          }
        }
      }
      
      // PRIORITY 2: Check metadata for events array
      if (metadata && metadata.events && Array.isArray(metadata.events)) {
        console.log('🎯 Using events from metadata:', metadata.events);
        return normalizeEvents(metadata.events);
      }
      
      // FALLBACK: Parse text if no metadata
      console.log('⚠️ No user events metadata found, falling back to text parsing');
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return [];
      const data = JSON.parse(jsonMatch[0]);

      // Handle user events list tool format: { success: true, events: [...] }
      if (data.success && Array.isArray(data.events)) {
        return normalizeEvents(data.events);
      }
      
      return [];
    } catch {
      return [];
    }
  };

  // Parse multi-day plan - metadata first approach
  const parsePlanFromContent = (content: string): EventData[] => {
    try {
      // PRIORITY 1: Check metadata for plan events
      if (metadata && metadata.state_data && metadata.state_data.tool_results) {
        const toolResults = metadata.state_data.tool_results;
        for (const result of toolResults) {
          if (result.tool_name === 'trip_planning_tool' && result.result && result.result.days) {
            console.log('🎯 Using plan events from tool result metadata:', result.result.days);
            const all: EventData[] = [];
            for (const day of result.result.days) {
              if (Array.isArray(day.events)) {
                const date = day.date || '';
                for (const ev of day.events) {
                  all.push(normalizeEvent({ ...ev, date_start: ev.date_start || date }));
                }
              }
            }
            return all;
          }
        }
      }
      
      // PRIORITY 2: Check metadata for plan array
      if (metadata && metadata.plan && Array.isArray(metadata.plan)) {
        console.log('🎯 Using plan from metadata:', metadata.plan);
        return normalizeEvents(metadata.plan);
      }
      
      // PRIORITY 3: Check metadata for days array
      if (metadata && metadata.days && Array.isArray(metadata.days)) {
        console.log('🎯 Using days from metadata:', metadata.days);
        const all: EventData[] = [];
        for (const day of metadata.days) {
          if (Array.isArray(day.events)) {
            const date = day.date || day.day || '';
            for (const ev of day.events) {
              all.push(normalizeEvent({ ...ev, date_start: ev.date_start || date }));
            }
          }
        }
        return all;
      }
      
      // FALLBACK: Parse text if no metadata
      console.log('⚠️ No plan metadata found, falling back to text parsing');
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return [];
      const data = JSON.parse(jsonMatch[0]);

      // Accept either { plan: [ ...events ] } or { days: [{ date, events: [...] }]} formats
      if (Array.isArray(data.plan)) {
        return normalizeEvents(data.plan);
      }
      if (Array.isArray(data.days)) {
        const all: EventData[] = [];
        for (const day of data.days) {
          if (Array.isArray(day.events)) {
            const date = day.date || day.day || '';
            for (const ev of day.events) {
              all.push(normalizeEvent({ ...ev, date_start: ev.date_start || date }));
            }
          }
        }
        return all;
      }
      
      // Handle trip planning tool format: { success: true, days: [...] }
      if (data.success && Array.isArray(data.days)) {
        const all: EventData[] = [];
        for (const day of data.days) {
          if (Array.isArray(day.events)) {
            const date = day.date || '';
            for (const ev of day.events) {
              all.push(normalizeEvent({ ...ev, date_start: ev.date_start || date }));
            }
          }
        }
        return all;
      }
      
      return [];
    } catch {
      return [];
    }
  };

  const normalizeEvents = (arr: any[]): EventData[] => arr.map(e => normalizeEvent(e));
  const normalizeEvent = (e: any): EventData => {
    const coords = e.coordinates || e.coords || e.location_coords || undefined;
    const lat = coords?.lat ?? coords?.x;
    const lng = coords?.lng ?? coords?.y;
    const coordinates = (typeof lat === 'number' && typeof lng === 'number') ? { x: lat, y: lng } : undefined;
    
    // Handle price conversion - keep as string or number depending on original type
    let price: number | string = 0;
    if (typeof e.price === 'number') {
      price = e.price;
    } else if (typeof e.price === 'string') {
      // Keep as string if it's already a string, but ensure it's valid
      const parsedPrice = parseFloat(e.price);
      price = isNaN(parsedPrice) ? '0' : e.price;
    }
    
    return {
      event_id: e.event_id,
      event_name: e.event_name || e.name || 'Planned Event',
      event_type: (e.event_type || e.type || 'general').toString(),
      date_start: e.date_start || e.date || '',
      date_end: e.date_end,
      time_start: e.time_start || e.startTime || e.time,
      time_end: e.time_end || e.endTime,
      location: e.location || e.address || '',
      price: price,
      directions: e.directions,
      url: e.url,
      description: e.description,
      created_at: e.created_at,
      coordinates
    } as EventData;
  };

  const parseChineseItinerary = (content: string): EventData | null => {
    try {
      // Look for Chinese itinerary patterns
      const hasItinerary = content.includes('行程規劃') || content.includes('行程概覽') || content.includes('日期') && content.includes('時間');
      
      if (!hasItinerary) return null;
      
      // Extract date (look for patterns like "2025年10月13日")
      // Try to find the most specific date mentioned in the itinerary
      const dateMatches = content.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/g);
      if (!dateMatches || dateMatches.length === 0) return null;
      
      // Use the last (most specific) date mentioned
      const lastDateMatch = dateMatches[dateMatches.length - 1];
      const dateParts = lastDateMatch.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
      if (!dateParts) return null;
      
      const year = dateParts[1];
      const month = dateParts[2].padStart(2, '0');
      const day = dateParts[3].padStart(2, '0');
      const formattedDate = `${year}/${month}/${day}`;
      
      // Extract time (look for patterns like "下午3時" or "15:30")
      const timeMatch = content.match(/(?:下午|上午)?(\d{1,2})[時:]/);
      let formattedTime = '';
      if (timeMatch) {
        let hour = parseInt(timeMatch[1]);
        if (content.includes('下午') && hour < 12) {
          hour += 12;
        }
        formattedTime = `${hour.toString().padStart(2, '0')}:00`;
      }
      
      // Extract location/restaurant name
      const locationMatch = content.match(/「([^」]+)」/);
      const location = locationMatch ? locationMatch[1] : '';
      
      // Extract address if available
      const addressMatch = content.match(/地址[：:]\s*([^\n]+)/);
      const address = addressMatch ? addressMatch[1].trim() : '';
      
      // Extract number of people
      const peopleMatch = content.match(/(\d+)人/);
      const people = peopleMatch ? peopleMatch[1] : '';
      
      // Create event data
      const eventData: EventData = {
        event_name: location ? `${location} 用餐` : '用餐行程',
        event_type: 'food',
        date_start: formattedDate,
        location: address || location || '香港',
        price: 0,
        description: `用餐行程 - ${people ? `${people}人` : ''} ${location ? `於${location}` : ''}`
      };
      
      if (formattedTime) {
        eventData.time_start = formattedTime;
      }
      
      return eventData;
    } catch (error) {
      console.error('Error parsing Chinese itinerary:', error);
      return null;
    }
  };

  const parsePrice = (priceStr: string): number => {
    if (priceStr.toLowerCase().includes('free')) return 0;
    const match = priceStr.match(/[\d.]+/);
    return match ? parseFloat(match[0]) : 0;
  };

  const parseInteractiveQuestions = (content: string): string[] => {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (data.questions && Array.isArray(data.questions)) {
          return data.questions;
        }
      }
      return [];
    } catch {
      return [];
    }
  };

  const parseInteractiveProgress = (content: string): { completed: number; total: number; percentage: number } | null => {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (data.progress) {
          return data.progress;
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const parseNextQuestion = (content: string): any => {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (data.next_question) {
          return data.next_question;
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const parseMapControlFromContent = (content: string): any => {
    try {
      // PRIORITY 1: Check metadata for map control data
      if (metadata && metadata.state_data && metadata.state_data.tool_results) {
        const toolResults = metadata.state_data.tool_results;
        for (const result of toolResults) {
          if (result.tool_name === 'control_map_tool' && result.result && result.result.action) {
            console.log('🎯 Using map control from tool result metadata:', result.result);
            return {
              action: result.result.action,
              data: result.result,
              message: result.result.message || 'Map control action executed'
            };
          }
        }
      }
      
      // PRIORITY 2: Check metadata for map control
      if (metadata && metadata.mapControl) {
        console.log('🎯 Using map control from metadata:', metadata.mapControl);
        return metadata.mapControl;
      }
      
      // FALLBACK: Parse text if no metadata
      console.log('⚠️ No map control metadata found, falling back to text parsing');
      
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        
        // Check for map control actions
        if (data.action && data.success) {
          return {
            action: data.action,
            data: data,
            message: data.message
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const parsePlaceFromContent = (content: string): Place | null => {
    try {
      // PRIORITY 1: Check metadata for place data
      if (metadata && metadata.state_data && metadata.state_data.tool_results) {
        const toolResults = metadata.state_data.tool_results;
        for (const result of toolResults) {
          if ((result.tool_name === 'search_places_around_location_tool') && result.result && result.result.places && Array.isArray(result.result.places) && result.result.places.length > 0) {
            console.log('🎯 Using place from tool result metadata:', result.result.places[0]);
            return result.result.places[0] as Place;
          }
          if (result.tool_name === 'get_place_details_tool' && result.result && result.result.place) {
            console.log('🎯 Using place details from tool result metadata:', result.result.place);
            return result.result.place as Place;
          }
        }
      }
      
      // PRIORITY 2: Check metadata for place
      if (metadata && metadata.place) {
        console.log('🎯 Using place from metadata:', metadata.place);
        return metadata.place as Place;
      }
      
      // PRIORITY 3: Check metadata for places array
      if (metadata && metadata.places && Array.isArray(metadata.places) && metadata.places.length > 0) {
        console.log('🎯 Using first place from metadata:', metadata.places[0]);
        return metadata.places[0] as Place;
      }
      
      // FALLBACK: Parse text if no metadata
      console.log('⚠️ No place metadata found, falling back to text parsing');
      
      // Try to find JSON in the content
      const jsonMatch = content.match(/\{[\s\S]*?\}(?=\s*$|\s*🔧|\s*$)/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        
        // Check if it's a place response
        if (data.success && data.place) {
          return data.place as Place;
        }
        
        // Check if it's a single place in places array
        if (data.success && data.places && Array.isArray(data.places) && data.places.length > 0) {
          return data.places[0] as Place;
        }
      }
      
      // Also try to parse the entire content as JSON if it starts with {
      if (content.trim().startsWith('{')) {
        const data = JSON.parse(content.trim());
        if (data.success && data.place) {
          return data.place as Place;
        }
        if (data.success && data.places && Array.isArray(data.places) && data.places.length > 0) {
          return data.places[0] as Place;
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  };

  const parsePlacesFromContent = (content: string): Place[] => {
    try {
      // PRIORITY 1: Check metadata for places data
      if (metadata && metadata.state_data && metadata.state_data.tool_results) {
        const toolResults = metadata.state_data.tool_results;
        for (const result of toolResults) {
          if ((result.tool_name === 'search_places_around_location_tool') && result.result && result.result.places && Array.isArray(result.result.places)) {
            console.log('🎯 Using places from tool result metadata:', result.result.places);
            return result.result.places as Place[];
          }
        }
      }
      
      // PRIORITY 2: Check metadata for places array
      if (metadata && metadata.places && Array.isArray(metadata.places)) {
        console.log('🎯 Using places from metadata:', metadata.places);
        return metadata.places as Place[];
      }
      
      // FALLBACK: Parse text if no metadata
      console.log('⚠️ No places metadata found, falling back to text parsing');
      
      // Split content by potential JSON boundaries and try to parse each part
      const parts = content.split(/(?=\{)/);
      
      for (const part of parts) {
        if (part.trim().startsWith('{')) {
          try {
            
            // Find the end of the JSON object by counting braces
            let braceCount = 0;
            let jsonEnd = -1;
            
            for (let i = 0; i < part.length; i++) {
              if (part[i] === '{') braceCount++;
              if (part[i] === '}') braceCount--;
              if (braceCount === 0) {
                jsonEnd = i;
                break;
              }
            }
            
            if (jsonEnd !== -1) {
              const jsonStr = part.substring(0, jsonEnd + 1);
              
              const data = JSON.parse(jsonStr);
              
              // Check if it's a places response
              if (data.success && data.places && Array.isArray(data.places)) {
                return data.places as Place[];
              }
            }
          } catch (e) {
            // Continue to next part
            continue;
          }
        }
      }
      
      return [];
    } catch (error) {
      return [];
    }
  };

  const parseLocationPermissionFromContent = (content: string): any => {
    try {
      // Try to parse as JSON first
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        const data = JSON.parse(jsonStr);
        
        // Check if it's a location permission request
        if (data.intervention_required === true && data.intervention_type === 'location_permission') {
          return {
            message: data.message || 'I need your current location to calculate the route. Please allow location access in your browser.',
            instructions: data.instructions || [
              "Click 'Allow' when your browser asks for location permission",
              'Make sure location services are enabled on your device',
              'If you deny permission, I can still show you the destination on the map'
            ],
            destination: data.destination,
            action: data.action,
            reason: data.reason
          };
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  };

  const parseRawJsonResponse = (content: string): any => {
    try {
      // Check if content is mostly JSON (starts with { and contains structured data)
      if (content.trim().startsWith('{') && content.includes('"') && content.includes(':')) {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonStr = jsonMatch[0];
          const data = JSON.parse(jsonStr);
          
          // Handle different types of raw JSON responses
          if (data.success === false && data.message) {
            return {
              title: '❌ 錯誤',
              message: data.message,
              details: data.reason ? `原因: ${data.reason}` : undefined
            };
          }
          
          if (data.success === true && data.message) {
            return {
              title: '✅ 成功',
              message: data.message,
              details: data.data ? `資料: ${JSON.stringify(data.data)}` : undefined
            };
          }
          
          // Handle tool responses
          if (data.tool_name && data.status) {
            return {
              title: `🔧 ${data.tool_name}`,
              message: data.status,
              details: data.result ? `結果: ${JSON.stringify(data.result)}` : undefined
            };
          }
          
          // Generic JSON response
          if (Object.keys(data).length > 0) {
            return {
              title: '📋 系統回應',
              message: '收到系統回應，但格式需要優化',
              details: `原始資料: ${JSON.stringify(data, null, 2)}`
            };
          }
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  };

  console.log('🔍 EventResponseParser: Main function called with:', { content: content.substring(0, 100), metadata });
  
  // Check for location permission request first
  const locationPermissionData = parseLocationPermissionFromContent(content);
  if (locationPermissionData) {
    return (
      <div className="my-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-blue-800">
            📍 需要位置權限
          </span>
        </div>
        <p className="text-sm text-blue-700 mb-3">
          {locationPermissionData.message}
        </p>
        <div className="space-y-2">
          {locationPermissionData.instructions && locationPermissionData.instructions.map((instruction: string, index: number) => (
            <div key={index} className="text-xs text-blue-600 flex items-start space-x-2">
              <span className="text-blue-500 mt-0.5">•</span>
              <span>{instruction}</span>
            </div>
          ))}
        </div>
        {locationPermissionData.destination && (
          <div className="mt-3 p-2 bg-blue-100 rounded text-xs text-blue-600">
            <strong>目的地:</strong> 緯度 {locationPermissionData.destination.lat}, 經度 {locationPermissionData.destination.lng}
          </div>
        )}
      </div>
    );
  }
  
  const eventData = parseEventFromContent(content);
  const planEvents = parsePlanFromContent(content);
  const userEvents = parseUserEventsFromContent(content);
  const questions = parseInteractiveQuestions(content);
  const progress = parseInteractiveProgress(content);
  const nextQuestion = parseNextQuestion(content);
  
  console.log('🔍 EventResponseParser: Parsed data:', { eventData, planEvents: planEvents.length, userEvents: userEvents.length });
  const mapControlData = parseMapControlFromContent(content);
  const placeData = parsePlaceFromContent(content);
  const placesData = parsePlacesFromContent(content);
  
  // Debug logging

  // Handle map control instructions
  if (mapControlData && onMapControl) {
    onMapControl(mapControlData.action, mapControlData.data);
    
    return (
      <div className="my-4 p-4 bg-pink-50 rounded-lg border border-pink-200">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-pink-800">
            🗺️ 地圖控制
          </span>
        </div>
        <p className="text-sm text-pink-700 mb-3">
          {mapControlData.message}
        </p>
        <div className="text-xs text-pink-600">
          動作: {mapControlData.action}
        </div>
      </div>
    );
  }

  // Handle single place
  if (placeData) {
    return (
      <div className="my-4">
        <PlaceCard
          place={placeData}
          onCenterMap={onCenterMap}
          onAddToEvents={onAddPlaceToEvents}
        />
      </div>
    );
  }

  // Handle multiple places
  if (placesData.length > 0) {
    return (
      <div className="my-4 space-y-3">
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-green-800">
            📍 找到 {placesData.length} 個地點
          </span>
        </div>
        {placesData.map((place, index) => (
          <PlaceCard
            key={place.id || index}
            place={place}
            onCenterMap={onCenterMap}
            onAddToEvents={onAddPlaceToEvents}
          />
        ))}
      </div>
    );
  }

  // If we have a complete event, show the event card
  if (eventData) {
    return (
      <div className="my-4">
        <EventCard
          event={eventData}
          onAddToSchedule={onAddToSchedule}
          onAddToList={onAddToList}
          onEditEvent={onEditEvent}
          onDeleteEvent={onDeleteEvent}
        />
      </div>
    );
  }

  // If we have user events list, show them
  if (userEvents.length > 0) {
    // Group events by date for better display
    const eventsByDate = userEvents.reduce((acc, event) => {
      const date = event.date_start;
      if (!acc[date]) acc[date] = [];
      acc[date].push(event);
      return acc;
    }, {} as Record<string, EventData[]>);

    const dates = Object.keys(eventsByDate).sort();
    const totalDays = dates.length;

    return (
      <div className="my-4 p-4 bg-pink-50 rounded-lg border border-pink-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-pink-800">
              Your Events ({userEvents.length} events across {totalDays} days)
            </span>
          </div>
        </div>
        
        <div className="space-y-3">
          {dates.slice(0, 5).map((date) => (
            <div key={date} className="bg-white rounded-lg p-3 border border-pink-100">
              <div className="text-xs font-medium text-pink-700 mb-2">
                {date}
              </div>
              <div className="space-y-2">
                {eventsByDate[date].map((ev, evIdx) => (
                  <div key={evIdx} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 flex-1">
                      <span className="px-1.5 py-0.5 bg-pink-100 rounded text-pink-700 text-[10px]">
                        {ev.time_start || '全天'}
                      </span>
                      <span className="font-medium text-sm truncate">{ev.event_name}</span>
                      <span className="text-xs text-gray-500 truncate">{ev.location}</span>
                    </div>
                    <div className="flex space-x-1">
                      {onAddToSchedule && (
                        <button
                          onClick={() => onAddToSchedule(ev)}
                          className="px-2 py-1 bg-pink-500 text-white rounded text-xs hover:bg-pink-600"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        {dates.length > 5 && (
          <div className="mt-2 text-xs text-pink-600 text-center">
            ... and {dates.length - 5} more days
          </div>
        )}
      </div>
    );
  }

  // If we have a plan of multiple events, show bulk actions
  if (planEvents.length > 0) {
    // Group events by date for better display
    const eventsByDate = planEvents.reduce((acc, event) => {
      const date = event.date_start;
      if (!acc[date]) acc[date] = [];
      acc[date].push(event);
      return acc;
    }, {} as Record<string, EventData[]>);

    const dates = Object.keys(eventsByDate).sort();
    const totalDays = dates.length;

    return (
      <div className="my-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-purple-800">
              AI 已建立 {totalDays} 天行程，共 {planEvents.length} 個活動
            </span>
          </div>
          {onAddManyToSchedule && (
            <button
              onClick={() => onAddManyToSchedule(planEvents)}
              className="px-3 py-1.5 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-lg text-xs hover:from-pink-600 hover:to-purple-700"
            >
              全部加入
            </button>
          )}
        </div>
        
        <div className="space-y-3">
          {dates.slice(0, 3).map((date, dateIdx) => (
            <div key={date} className="bg-white rounded-lg p-3 border border-purple-100">
              <div className="text-xs font-medium text-purple-700 mb-2">
                第 {dateIdx + 1} 天 - {date}
              </div>
              <div className="space-y-1">
                {eventsByDate[date].slice(0, 3).map((ev, evIdx) => (
                  <div key={evIdx} className="text-xs text-purple-800 flex items-center space-x-2">
                    <span className="px-1.5 py-0.5 bg-purple-100 rounded text-purple-700 text-[10px]">
                      {ev.time_start || '全天'}
                    </span>
                    <span className="font-medium truncate">{ev.event_name}</span>
                    {ev.coordinates && (
                      <span className="text-[10px] text-green-600">📍</span>
                    )}
                  </div>
                ))}
                {eventsByDate[date].length > 3 && (
                  <div className="text-[10px] text-purple-500">
                    ... 還有 {eventsByDate[date].length - 3} 個活動
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {dates.length > 3 && (
            <div className="text-[11px] text-purple-500 text-center">
              ... 以及其他 {dates.length - 3} 天的行程
            </div>
          )}
        </div>
      </div>
    );
  }

  // If we have interactive questions, show them
  if (questions.length > 0) {
    return (
      <div className="my-4 p-4 bg-pink-50 rounded-lg border border-pink-200">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-pink-800">
              Let's create your event step by step!
            </span>
          </div>
          
          {progress && (
            <div className="w-full bg-pink-200 rounded-full h-2">
              <div
                className="bg-pink-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              ></div>
            </div>
          )}
          
          {progress && (
            <p className="text-xs text-pink-600">
              Progress: {progress.completed}/{progress.total} steps ({progress.percentage.toFixed(0)}%)
            </p>
          )}
          
          <div className="space-y-2">
            {questions.map((question, index) => (
              <div key={index} className="text-sm text-pink-700">
                <div dangerouslySetInnerHTML={{ __html: question.replace(/\n/g, '<br/>') }} />
              </div>
            ))}
          </div>
          
          {nextQuestion && (
            <div className="p-3 bg-white rounded border border-pink-300">
              <p className="text-sm font-medium text-gray-800 mb-1">
                Next: {nextQuestion.label}
              </p>
              <p className="text-xs text-gray-600 mb-2">
                {nextQuestion.description}
              </p>
              <p className="text-xs text-gray-500">
                Example: {nextQuestion.example}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // If we have missing fields information, show it
  if (content.includes('missing_fields') || content.includes('I need some additional information')) {
    return (
      <div className="my-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-yellow-800">
            Additional Information Needed
          </span>
        </div>
        <p className="text-sm text-yellow-700">
          Please provide the missing information to create your event.
        </p>
      </div>
    );
  }

  // If we have itinerary information but no event was parsed, suggest creating an event
  if (content.includes('行程規劃') || content.includes('行程概覽') || 
      (content.includes('日期') && content.includes('時間') && content.includes('地點'))) {
    return (
      <div className="my-4 p-4 bg-green-50 rounded-lg border border-green-200">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-green-800">
            行程資訊已準備好
          </span>
        </div>
        <p className="text-sm text-green-700 mb-3">
          我已經為您準備了詳細的行程資訊。您可以將此行程添加到您的日程安排中。
        </p>
        <div className="flex space-x-2">
          <button
            onClick={() => {
              // Try to parse the content as an event and add to schedule
              const parsedEvent = parseEventFromContent(content);
              if (parsedEvent && onAddToSchedule) {
                onAddToSchedule(parsedEvent);
              }
            }}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors text-sm font-medium"
          >
            <span>添加到日程</span>
          </button>
          <button
            onClick={() => {
              // Try to parse the content as an event and add to list
              const parsedEvent = parseEventFromContent(content);
              if (parsedEvent && onAddToList) {
                onAddToList(parsedEvent);
              }
            }}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
          >
            <span>保存到列表</span>
          </button>
        </div>
      </div>
    );
  }

  // Check for event selection prompt
  if (content.includes('Event Selection Required') || content.includes('requires_user_selection')) {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (data.requires_user_selection && data.available_events) {
          const events = data.available_events.map((event: any) => normalizeEvent(event));
          const selectionPrompt = data.selection_prompt || 'Please select events:';
          
          if (onEventSelection) {
            onEventSelection(events, selectionPrompt);
          }
          
          return (
            <div className="my-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-center space-x-2 mb-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-purple-800">
                  Event Selection Required
                </span>
              </div>
              <div className="space-y-2">
                {events.map((event: EventData, index: number) => (
                  <div key={index} className="p-3 bg-white rounded-lg border border-purple-100">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{event.event_name}</h4>
                        <p className="text-sm text-gray-600">{event.location}</p>
                        <p className="text-xs text-gray-500">{event.date_start} • {event.price}</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => onAddToSchedule?.(event)}
                          className="px-3 py-1 bg-purple-500 text-white rounded text-xs hover:bg-purple-600"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 p-3 bg-purple-100 rounded-lg">
                <p className="text-sm text-purple-800">
                  <strong>Instructions:</strong> Click "Add" on individual events or reply with numbers (e.g., "1,3,5") to select multiple events.
                </p>
              </div>
            </div>
          );
        }
      }
    } catch (error) {
      console.error('Error parsing event selection:', error);
    }
  }

  // Check if content is raw JSON that should be converted to user-friendly message
  const rawJsonResponse = parseRawJsonResponse(content);
  if (rawJsonResponse) {
    return (
      <div className="my-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-gray-800">
            {rawJsonResponse.title}
          </span>
        </div>
        <p className="text-sm text-gray-700 mb-3">
          {rawJsonResponse.message}
        </p>
        {rawJsonResponse.details && (
          <div className="text-xs text-gray-600">
            {rawJsonResponse.details}
          </div>
        )}
      </div>
    );
  }

  // Default: return null if no special parsing was successful
  // The message content will be shown separately in ChatSection
  return null;
};

export default EventResponseParser;
