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
      
      // First check if we have structured event data in metadata
      if (metadata && metadata.hasStructuredEvent && metadata.eventData) {
        console.log('🎯 Using structured event data from metadata:', metadata.eventData);
        return metadata.eventData as EventData;
      }
      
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
      
      // Parse Chinese event creation response
      if (content.includes('已成功為您建立活動') && content.includes('🎯 **活動詳情**')) {
        // Extract event information from Chinese formatted text
        const nameMatch = content.match(/🎉 名稱：(.*?)(?:\n|$)/);
        const typeMatch = content.match(/🏷️ 類型：(.*?)(?:\n|$)/);
        const dateMatch = content.match(/📅 日期：(.*?)(?:\n|$)/);
        const timeMatch = content.match(/🕐 時間：(.*?)(?:\n|$)/);
        const locationMatch = content.match(/📍 地點：(.*?)(?:\n|$)/);
        const priceMatch = content.match(/💰 費用：(.*?)(?:\n|$)/);
        
        if (nameMatch) {
          const eventData: EventData = {
            event_name: nameMatch[1].trim(),
            event_type: typeMatch ? typeMatch[1].trim().toLowerCase() : 'general',
            date_start: dateMatch ? dateMatch[1].trim() : '',
            time_start: timeMatch ? timeMatch[1].trim().split(' - ')[0] : '',
            time_end: timeMatch ? timeMatch[1].trim().split(' - ')[1] : '',
            location: locationMatch ? locationMatch[1].trim() : '',
            price: priceMatch ? parseFloat(priceMatch[1].trim().replace(/[^\d.]/g, '')) || 0 : 0,
            url: '',
            description: `活動：${nameMatch[1].trim()}`
          };
          return eventData;
        }
      }
      
      // Try to extract event information from formatted text (English)
      const eventMatch = content.match(/🎉 \*\*(.*?)\*\*/);
      if (eventMatch) {
        let eventName = eventMatch[1];
        // Remove "Event Created Successfully:" prefix if present
        if (eventName.startsWith('Event Created Successfully:')) {
          eventName = eventName.replace('Event Created Successfully:', '').trim();
        }
        
        // Extract other details using regex patterns
        const typeMatch = content.match(/🏷️ Type: (.*?)(?:\n|$)/);
        const dateMatch = content.match(/📅 Date: (.*?)(?:\n|$)/);
        const locationMatch = content.match(/📍 Location: (.*?)(?:\n|$)/);
        const priceMatch = content.match(/💰 Price: (.*?)(?:\n|$)/);
        const timeMatch = content.match(/🕐 Time: (.*?)(?:\n|$)/);
        const endTimeMatch = content.match(/🕕 End Time: (.*?)(?:\n|$)/);
        const endDateMatch = content.match(/📅 End Date: (.*?)(?:\n|$)/);
        const directionsMatch = content.match(/🧭 Directions: (.*?)(?:\n|$)/);
        const urlMatch = content.match(/🔗 More Info: (.*?)(?:\n|$)/);
        
        const eventData: EventData = {
          event_name: eventName,
          event_type: typeMatch ? typeMatch[1].toLowerCase() : 'general',
          date_start: dateMatch ? dateMatch[1] : '',
          location: locationMatch ? locationMatch[1] : '',
          price: priceMatch ? parsePrice(priceMatch[1]) : 0
        };
        
        if (endDateMatch) eventData.date_end = endDateMatch[1];
        if (timeMatch) eventData.time_start = timeMatch[1];
        if (endTimeMatch) eventData.time_end = endTimeMatch[1];
        if (directionsMatch) eventData.directions = directionsMatch[1];
        if (urlMatch) eventData.url = urlMatch[1];
        
        return eventData;
      }
      
      // Try to extract event information from Chinese itinerary text
      const chineseEventData = parseChineseItinerary(content);
      if (chineseEventData) {
        return chineseEventData;
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing event from content:', error);
      return null;
    }
  };

  // Parse user events list JSON structure
  const parseUserEventsFromContent = (content: string): EventData[] => {
    try {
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

  // Parse multi-day plan JSON structure
  const parsePlanFromContent = (content: string): EventData[] => {
    try {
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
    return {
      event_id: e.event_id,
      event_name: e.event_name || e.name || 'Planned Event',
      event_type: (e.event_type || e.type || 'general').toString(),
      date_start: e.date_start || e.date || '',
      date_end: e.date_end,
      time_start: e.time_start || e.startTime,
      time_end: e.time_end || e.endTime,
      location: e.location || e.address || '',
      price: typeof e.price === 'number' ? e.price : 0,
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

  console.log('🔍 EventResponseParser: Main function called with:', { content: content.substring(0, 100), metadata });
  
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

  // Default: return the content as ReactMarkdown if no special parsing was successful
  return (
    <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-100 text-gray-800">
      <div className="text-sm prose prose-sm max-w-none">
        <ReactMarkdown 
          remarkPlugins={[remarkGfm]}
          components={{
            p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
            ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
            li: ({ children }) => <li className="mb-1">{children}</li>,
            strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
            em: ({ children }) => <em className="italic">{children}</em>,
            code: ({ children }) => <code className="bg-gray-200 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
            pre: ({ children }) => <pre className="bg-gray-200 p-2 rounded text-xs font-mono overflow-x-auto">{children}</pre>,
            blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic">{children}</blockquote>,
            h1: ({ children }) => <h1 className="text-lg font-bold mb-2">{children}</h1>,
            h2: ({ children }) => <h2 className="text-base font-bold mb-2">{children}</h2>,
            h3: ({ children }) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
};

export default EventResponseParser;
