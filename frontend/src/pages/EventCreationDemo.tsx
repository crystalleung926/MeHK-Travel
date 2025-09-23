import React, { useState, useEffect } from 'react';
import { CalendarPlus, Plus, MessageCircle } from 'lucide-react';
import StreamingChat from '../components/StreamingChat';
import EventCard, { type EventData } from '../components/EventCard';

const EventCreationDemo: React.FC = () => {
  const [scheduledEvents, setScheduledEvents] = useState<EventData[]>([]);
  const [savedEvents, setSavedEvents] = useState<EventData[]>([]);
  const [sessionId, setSessionId] = useState<string>('');

  // Generate a unique session ID on component mount
  useEffect(() => {
    const generateSessionId = () => {
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 15);
      return `event_demo_${timestamp}_${random}`;
    };

    // Generate a new session ID for each component mount
    const newSessionId = generateSessionId();
    setSessionId(newSessionId);
  }, []);

  const handleAddToSchedule = (event: EventData) => {
    setScheduledEvents(prev => [...prev, event]);
    console.log('Added to schedule:', event);
  };

  const handleAddToList = (event: EventData) => {
    setSavedEvents(prev => [...prev, event]);
    console.log('Added to list:', event);
  };

  const removeFromSchedule = (eventId: string) => {
    setScheduledEvents(prev => prev.filter(event => event.event_id !== eventId));
  };

  const removeFromList = (eventId: string) => {
    setSavedEvents(prev => prev.filter(event => event.event_id !== eventId));
  };

  const startNewSession = () => {
    const newSessionId = `event_demo_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    setSessionId(newSessionId);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Event Creation Demo
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Try creating events with the AI chatbot! Ask questions like:
            <br />
            "Create an event called Hong Kong Art Festival" or
            <br />
            "I want to create a cultural event for next weekend"
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chat Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <MessageCircle className="w-6 h-6 text-blue-500" />
                    <h2 className="text-xl font-semibold">AI Event Creator</h2>
                  </div>
                  <button
                    onClick={startNewSession}
                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                    title="Start new conversation"
                  >
                    New Chat
                  </button>
                </div>
              </div>
              <div className="h-96">
                {sessionId ? (
                  <StreamingChat
                    userId="demo_user"
                    sessionId={sessionId}
                    onAddToSchedule={handleAddToSchedule}
                    onAddToList={handleAddToList}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-gray-500">Loading chat...</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Scheduled Events */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center space-x-2 mb-4">
                <CalendarPlus className="w-5 h-5 text-blue-500" />
                <h3 className="text-lg font-semibold">Scheduled Events</h3>
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                  {scheduledEvents.length}
                </span>
              </div>
              
              {scheduledEvents.length === 0 ? (
                <p className="text-gray-500 text-sm">No events scheduled yet</p>
              ) : (
                <div className="space-y-3">
                  {scheduledEvents.map((event, index) => (
                    <div key={event.event_id || index} className="border border-gray-200 rounded-lg p-3">
                      <h4 className="font-medium text-sm">{event.event_name}</h4>
                      <p className="text-xs text-gray-600">{event.date_start}</p>
                      <p className="text-xs text-gray-600">{event.location}</p>
                      <button
                        onClick={() => removeFromSchedule(event.event_id || '')}
                        className="text-xs text-red-500 hover:text-red-700 mt-1"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Saved Events */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Plus className="w-5 h-5 text-green-500" />
                <h3 className="text-lg font-semibold">Saved Events</h3>
                <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                  {savedEvents.length}
                </span>
              </div>
              
              {savedEvents.length === 0 ? (
                <p className="text-gray-500 text-sm">No events saved yet</p>
              ) : (
                <div className="space-y-3">
                  {savedEvents.map((event, index) => (
                    <div key={event.event_id || index} className="border border-gray-200 rounded-lg p-3">
                      <h4 className="font-medium text-sm">{event.event_name}</h4>
                      <p className="text-xs text-gray-600">{event.date_start}</p>
                      <p className="text-xs text-gray-600">{event.location}</p>
                      <button
                        onClick={() => removeFromList(event.event_id || '')}
                        className="text-xs text-red-500 hover:text-red-700 mt-1"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sample Event Cards */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Sample Event Cards
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <EventCard
              event={{
                event_id: "sample_1",
                event_name: "Hong Kong Art Festival 2024",
                event_type: "cultural",
                date_start: "2024/12/25",
                date_end: "2024/12/26",
                time_start: "14:30",
                time_end: "18:00",
                location: "Hong Kong Cultural Centre, Tsim Sha Tsui",
                price: 150.0,
                directions: "Take MTR to Tsim Sha Tsui Station, Exit E",
                url: "https://example.com/art-festival",
                description: "A celebration of Hong Kong's rich cultural heritage with local and international artists"
              }}
              onAddToSchedule={handleAddToSchedule}
              onAddToList={handleAddToList}
            />
            
            <EventCard
              event={{
                event_id: "sample_2",
                event_name: "Central Park Music Night",
                event_type: "music",
                date_start: "2024/12/28",
                time_start: "19:00",
                time_end: "22:00",
                location: "Central Park, Central",
                price: 0,
                description: "Free outdoor music performance featuring local bands"
              }}
              onAddToSchedule={handleAddToSchedule}
              onAddToList={handleAddToList}
            />
            
            <EventCard
              event={{
                event_id: "sample_3",
                event_name: "Food Festival at Temple Street",
                event_type: "food",
                date_start: "2024/12/30",
                date_end: "2025/01/01",
                time_start: "10:00",
                time_end: "23:00",
                location: "Temple Street Night Market, Yau Ma Tei",
                price: 0,
                directions: "Take MTR to Yau Ma Tei Station, Exit A2",
                description: "Traditional Hong Kong street food festival"
              }}
              onAddToSchedule={handleAddToSchedule}
              onAddToList={handleAddToList}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventCreationDemo;
