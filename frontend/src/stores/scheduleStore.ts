import { create } from 'zustand';
import type { Event as EventType } from '../models/Event';
import { convertFormDataToPlanned, convertMapSearchToPlanned, mapEventToPlanned } from '../utils/eventUtils';

export interface PlannedEvent extends EventType {
  startTime: string;
  endTime: string;
  weatherRisk: 'low' | 'medium' | 'high';
  isIndoor: boolean;
  coordinates?: {
    x: number;
    y: number;
  };
  sequenceNumber?: number;
}

interface ScheduleState {
  // State
  plannedEvents: PlannedEvent[];
  startDate: string;
  endDate: string;
  currentDay: number; // 1-based day index
  totalDays: number;
  
  // Actions
  setPlannedEvents: (events: PlannedEvent[]) => void;
  addPlannedEvent: (event: PlannedEvent) => void;
  updatePlannedEvent: (id: string, updates: Partial<PlannedEvent>) => void;
  removePlannedEvent: (id: string) => void;
  reorderEvents: (fromIndex: number, toIndex: number) => void;
  
  // Date management
  setDateRange: (startDate: string, endDate: string) => void;
  setCurrentDay: (day: number) => void;
  getCurrentDate: () => string;
  getEventsForCurrentDay: () => PlannedEvent[];
  
  // Event action handlers
  handleAddEventFromMap: (searchData: any) => void;
  handleAddEventFromForm: (formData: any) => void;
  handleAddEventFromList: (eventData: any) => void;
  handleAddManyEventsFromList: (events: any[]) => void;
  handleReorderEvents: (reorderedEvents: PlannedEvent[]) => void;
  
  // Utility
  cleanup: () => void;
}

export const useScheduleStore = create<ScheduleState>((set, get) => {
  // Get today's date in YYYY-MM-DD format
  const today = new Date();
  const todayString = today.toISOString().split('T')[0];
  
  // Set default date range (today to 3 days from now)
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + 2);
  const endDateString = endDate.toISOString().split('T')[0];
  
  return {
    // Initial state
    plannedEvents: [],
    startDate: todayString,
    endDate: endDateString,
    currentDay: 1,
    totalDays: 3,
    
    // Event actions
    setPlannedEvents: (events: PlannedEvent[]) => {
      set({ plannedEvents: events });
    },
    
    addPlannedEvent: (event: PlannedEvent) => {
      console.log('🎯 ScheduleStore: addPlannedEvent called with:', event);
      set((state) => {
        const newEvents = [...state.plannedEvents, event];
        console.log('🎯 ScheduleStore: Updated plannedEvents:', newEvents);
        return { plannedEvents: newEvents };
      });
    },
    
    updatePlannedEvent: (id: string, updates: Partial<PlannedEvent>) => {
      set((state) => ({
        plannedEvents: state.plannedEvents.map(event =>
          event.id === id ? { ...event, ...updates } : event
        )
      }));
    },
    
    removePlannedEvent: (id: string) => {
      set((state) => ({
        plannedEvents: state.plannedEvents.filter(event => event.id !== id)
      }));
    },
    
    reorderEvents: (fromIndex: number, toIndex: number) => {
      set((state) => {
        const events = [...state.plannedEvents];
        const [movedEvent] = events.splice(fromIndex, 1);
        events.splice(toIndex, 0, movedEvent);
        
        // Update sequence numbers
        const updatedEvents = events.map((event, index) => ({
          ...event,
          sequenceNumber: index + 1
        }));
        
        return { plannedEvents: updatedEvents };
      });
    },
    
    // Date management
    setDateRange: (startDate: string, endDate: string) => {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      
      set({ 
        startDate, 
        endDate, 
        totalDays,
        currentDay: 1 // Reset to first day
      });
    },
    
    setCurrentDay: (day: number) => {
      const { totalDays } = get();
      if (day >= 1 && day <= totalDays) {
        set({ currentDay: day });
      }
    },
    
    getCurrentDate: () => {
      const { startDate, currentDay } = get();
      const start = new Date(startDate);
      const current = new Date(start);
      current.setDate(start.getDate() + currentDay - 1);
      return current.toISOString().split('T')[0];
    },
    
    getEventsForCurrentDay: () => {
      const { plannedEvents, getCurrentDate } = get();
      const currentDate = getCurrentDate();
      return plannedEvents.filter(event => event.date === currentDate);
    },
    
    // Event action handlers
    handleAddEventFromMap: (searchData: any) => {
      const { plannedEvents, getCurrentDate, addPlannedEvent } = get();
      console.log('🎯 Adding event from MapSearch:', searchData);
      const plannedEvent = convertMapSearchToPlanned(searchData, plannedEvents, getCurrentDate());
      addPlannedEvent(plannedEvent);
      console.log('🎉 Event added successfully!');
    },
    
    handleAddEventFromForm: (formData: any) => {
      const { plannedEvents, getCurrentDate, addPlannedEvent } = get();
      const plannedEvent = convertFormDataToPlanned(formData, plannedEvents, getCurrentDate());
      addPlannedEvent(plannedEvent);
    },
    
    handleAddEventFromList: (eventData: any) => {
      const { plannedEvents, getCurrentDate, addPlannedEvent } = get();
      console.log('🎯 ScheduleStore: Adding event from list:', eventData);
      const plannedEvent = mapEventToPlanned(eventData, plannedEvents, getCurrentDate());
      console.log('🎯 ScheduleStore: Converted to PlannedEvent:', plannedEvent);
      addPlannedEvent(plannedEvent);
      console.log('✅ ScheduleStore: Event added successfully!');
    },
    
    handleAddManyEventsFromList: (events: any[]) => {
      const { plannedEvents, getCurrentDate, addPlannedEvent } = get();
      events.forEach(eventData => {
        const plannedEvent = mapEventToPlanned(eventData, plannedEvents, getCurrentDate());
        addPlannedEvent(plannedEvent);
      });
    },
    
    handleReorderEvents: (reorderedEvents: PlannedEvent[]) => {
      console.log('Events reordered:', reorderedEvents);
      // Update sequence numbers and set the new order
      const updatedEvents = reorderedEvents.map((event, index) => ({
        ...event,
        sequenceNumber: index + 1
      }));
      set({ plannedEvents: updatedEvents });
    },
    
    cleanup: () => {
      // Cleanup any resources if needed
      set({
        plannedEvents: []
      });
    },
  };
});
