import { create } from 'zustand';
import type { RouteRecommendation } from '../types/routeRecommendation';
import type { PlannedEvent } from './scheduleStore';

export interface RouteEventData {
  id: string;
  routeId: string;
  eventName: string;
  eventType: string;
  location: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  dateStart: string;
  timeStart: string;
  description: string;
  price: number;
  url?: string;
  status: 'pending' | 'creating' | 'created' | 'failed';
  error?: string;
  createdAt: string;
}

interface RouteEventStoreState {
  // State
  routeEvents: RouteEventData[];
  isCreatingEvent: boolean;
  lastCreatedEvent: RouteEventData | null;
  
  // Actions
  createEventFromRoute: (route: RouteRecommendation) => Promise<void>;
  updateEventStatus: (eventId: string, status: RouteEventData['status'], error?: string) => void;
  removeRouteEvent: (eventId: string) => void;
  clearRouteEvents: () => void;
  getRouteEvent: (eventId: string) => RouteEventData | undefined;
  getRouteEventsByStatus: (status: RouteEventData['status']) => RouteEventData[];
}

// Helper function to extract destination from route
const extractDestinationFromRoute = (route: RouteRecommendation) => {
  // Find the destination step (usually the last step or a step with type 'destination')
  const destinationStep = route.steps.find(step => step.type === 'destination') || 
                         route.steps[route.steps.length - 1];
  
  const destinationName = destinationStep?.locationName || 'Unknown Destination';
  
  // Try to get coordinates from mapData if available
  const coordinates = route.mapData?.endCoordinates ? {
    lat: route.mapData.endCoordinates.lat,
    lng: route.mapData.endCoordinates.lng
  } : undefined;
  
  return {
    name: destinationName,
    location: destinationName,
    coordinates
  };
};

// Helper function to directly create event (no AI/API needed)
const createEventDirectly = async (eventData: Omit<RouteEventData, 'id' | 'status' | 'createdAt' | 'routeId'>): Promise<boolean> => {
  try {
    console.log('✅ RouteEventStore: Creating event directly from route data:', eventData.eventName);
    // No API call needed - we'll directly add to schedule store
    return true;
  } catch (error) {
    console.error('❌ Error creating event directly:', error);
    return false;
  }
};

// Helper function to convert RouteEventData to PlannedEvent
const convertRouteEventToPlannedEvent = (routeEvent: RouteEventData): PlannedEvent => {
  // Parse the date and time
  const eventDate = new Date(`${routeEvent.dateStart}T${routeEvent.timeStart}:00`);
  const endTime = new Date(eventDate.getTime() + 60 * 60 * 1000); // Add 1 hour duration
  
  return {
    id: routeEvent.id,
    name: routeEvent.eventName,
    event_type: routeEvent.eventType,
    date: routeEvent.dateStart,
    startTime: routeEvent.timeStart,
    endTime: endTime.toTimeString().slice(0, 5), // HH:MM format
    location: routeEvent.location,
    price: routeEvent.price.toString(),
    description: routeEvent.description,
    url: routeEvent.url,
    weatherRisk: 'low' as const,
    isIndoor: false, // Assume outdoor for travel events
    coordinates: routeEvent.coordinates ? {
      x: routeEvent.coordinates.lng, // Note: x = longitude, y = latitude
      y: routeEvent.coordinates.lat
    } : undefined,
    sequenceNumber: 1 // Will be updated by schedule store
  };
};

export const useRouteEventStore = create<RouteEventStoreState>((set, get) => ({
  // Initial state
  routeEvents: [],
  isCreatingEvent: false,
  lastCreatedEvent: null,

  // Create event from route
  createEventFromRoute: async (route: RouteRecommendation) => {
    console.log('🎯 RouteEventStore: createEventFromRoute called with route:', route);
    
    const destination = extractDestinationFromRoute(route);
    console.log('📍 RouteEventStore: Extracted destination:', destination);
    
    // Calculate estimated arrival time as event start time
    const now = new Date();
    const arrivalTime = new Date(now.getTime() + route.totalTravelTimeMinutes * 60000);
    
    const eventId = `route_event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const routeEvent: RouteEventData = {
      id: eventId,
      routeId: route.id || `route_${Date.now()}`,
      eventName: `Visit ${destination.name}`,
      eventType: 'travel',
      location: destination.location,
      coordinates: destination.coordinates,
      dateStart: arrivalTime.toISOString().split('T')[0], // YYYY-MM-DD format
      timeStart: arrivalTime.toTimeString().slice(0, 5), // HH:MM format
      description: `Planned visit via ${route.type || 'recommended'} route. Estimated travel time: ${route.totalTravelTimeMinutes} minutes.`,
      price: 0,
      url: route.navigationUrl,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    console.log('📝 RouteEventStore: Created route event data:', routeEvent);

    // Add to store with pending status
    set((state) => ({
      routeEvents: [...state.routeEvents, routeEvent],
      isCreatingEvent: true
    }));

    console.log('🔄 RouteEventStore: Added event to store, starting creation process');

    try {
      // Update status to creating
      get().updateEventStatus(eventId, 'creating');
      console.log('🔄 RouteEventStore: Updated status to creating');

      // Create event directly (no API call needed)
      const success = await createEventDirectly(routeEvent);
      console.log('📡 RouteEventStore: Direct event creation result:', success);

      if (success) {
        // Update status to created
        get().updateEventStatus(eventId, 'created');
        
        // Set as last created event
        const updatedEvent = { ...routeEvent, status: 'created' as const };
        set({ lastCreatedEvent: updatedEvent, isCreatingEvent: false });
        
        // Convert to PlannedEvent and add to schedule store immediately
        try {
          const plannedEvent = convertRouteEventToPlannedEvent(updatedEvent);
          console.log('🔄 RouteEventStore: Converted to PlannedEvent:', plannedEvent);
          
          // Import and use schedule store dynamically to avoid circular dependencies
          const { useScheduleStore } = await import('./scheduleStore');
          const scheduleStore = useScheduleStore.getState();
          scheduleStore.addPlannedEvent(plannedEvent);
          
          console.log('✅ RouteEventStore: Event added to schedule successfully:', plannedEvent.name);
        } catch (scheduleError) {
          console.error('❌ RouteEventStore: Error adding event to schedule:', scheduleError);
          // Still mark as failed if we can't add to schedule
          get().updateEventStatus(eventId, 'failed', `Error adding to schedule: ${scheduleError}`);
          set({ isCreatingEvent: false });
          return;
        }
        
        console.log('✅ RouteEventStore: Event created and added to schedule successfully:', routeEvent.eventName);
      } else {
        // Update status to failed
        get().updateEventStatus(eventId, 'failed', 'Failed to create event directly');
        set({ isCreatingEvent: false });
        console.log('❌ RouteEventStore: Event creation failed');
      }
    } catch (error) {
      console.error('❌ RouteEventStore: Error creating event from route:', error);
      get().updateEventStatus(eventId, 'failed', `Error: ${error}`);
      set({ isCreatingEvent: false });
    }
  },

  // Update event status
  updateEventStatus: (eventId: string, status: RouteEventData['status'], error?: string) => {
    set((state) => ({
      routeEvents: state.routeEvents.map(event =>
        event.id === eventId
          ? { ...event, status, error }
          : event
      )
    }));
  },

  // Remove route event
  removeRouteEvent: (eventId: string) => {
    set((state) => ({
      routeEvents: state.routeEvents.filter(event => event.id !== eventId),
      lastCreatedEvent: state.lastCreatedEvent?.id === eventId ? null : state.lastCreatedEvent
    }));
  },

  // Clear all route events
  clearRouteEvents: () => {
    set({
      routeEvents: [],
      lastCreatedEvent: null,
      isCreatingEvent: false
    });
  },

  // Get specific route event
  getRouteEvent: (eventId: string) => {
    const { routeEvents } = get();
    return routeEvents.find(event => event.id === eventId);
  },

  // Get route events by status
  getRouteEventsByStatus: (status: RouteEventData['status']) => {
    const { routeEvents } = get();
    return routeEvents.filter(event => event.status === status);
  }
}));
