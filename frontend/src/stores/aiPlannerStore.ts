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

export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  warning?: {
    type: string;
    message: string;
  };
}


interface AIPlannerState {
  // Date and navigation
  startDate: string;
  endDate: string;
  currentDay: number; // 1-based day index
  totalDays: number;
  
  // UI state
  isMobile: boolean;
  isChatOpen: boolean;
  isChatMinimized: boolean;
  isBottomSheetOpen: boolean;
  isEventModalOpen: boolean;
  
  // Data
  plannedEvents: PlannedEvent[];
  weatherData: WeatherData;
  
  // Loading states
  isWeatherLoading: boolean;
  weatherError: string | null;
  
  // Actions
  setDateRange: (startDate: string, endDate: string) => void;
  setCurrentDay: (day: number) => void;
  setMobile: (isMobile: boolean) => void;
  toggleChat: () => void;
  toggleChatMinimize: () => void;
  setChatMinimized: (minimized: boolean) => void;
  toggleBottomSheet: () => void;
  setEventModalOpen: (open: boolean) => void;
  
  // Events
  setPlannedEvents: (events: PlannedEvent[]) => void;
  addPlannedEvent: (event: PlannedEvent) => void;
  updatePlannedEvent: (id: string, updates: Partial<PlannedEvent>) => void;
  removePlannedEvent: (id: string) => void;
  reorderEvents: (fromIndex: number, toIndex: number) => void;
  
  // Event action handlers
  handleAddEventFromMap: (searchData: any) => void;
  handleAddEventFromForm: (formData: any) => void;
  handleAddEventFromList: (eventData: any) => void;
  handleAddManyEventsFromList: (events: any[]) => void;
  handleReorderEvents: (reorderedEvents: PlannedEvent[]) => void;
  
  // Weather
  setWeatherData: (data: WeatherData) => void;
  setWeatherLoading: (loading: boolean) => void;
  setWeatherError: (error: string | null) => void;
  fetchWeatherData: (forceRefresh?: boolean) => Promise<void>;
  
  
  // Utility
  getCurrentDate: () => string;
  getEventsForCurrentDay: () => PlannedEvent[];
  initializeMobileDetection: () => void;
  cleanup: () => void;
  
}

export const useAIPlannerStore = create<AIPlannerState>((set, get) => {
  // Get today's date in YYYY-MM-DD format
  const today = new Date();
  const todayString = today.toISOString().split('T')[0];
  
  // Set default date range (today to 3 days from now)
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + 2);
  const endDateString = endDate.toISOString().split('T')[0];
  
  return {
    // Initial state
    startDate: todayString,
    endDate: endDateString,
    currentDay: 1,
    totalDays: 3,
    isMobile: false,
    isChatOpen: false,
    isChatMinimized: false, // Desktop chat starts visible
    isBottomSheetOpen: false, // Mobile bottom sheet starts closed
    plannedEvents: [],
    weatherData: {
      temperature: 0,
      condition: '',
      humidity: 0,
      windSpeed: 0,
      uvIndex: 0
    },
    isWeatherLoading: false,
    weatherError: null,
    isEventModalOpen: false,
    
    // Date and navigation actions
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
    
    // UI actions
    setMobile: (isMobile: boolean) => {
      set({ 
        isMobile,
        isChatMinimized: isMobile // Desktop: chat visible, Mobile: chat hidden
      });
    },
    
    toggleChat: () => {
      set((state) => ({ 
        isChatOpen: !state.isChatOpen,
        isChatMinimized: false // Reset minimized state when opening
      }));
    },
    
    toggleChatMinimize: () => {
      console.log('🔄 toggleChatMinimize function called');
      set((state) => {
        const newMinimized = !state.isChatMinimized;
        console.log('📱 Chat minimized state changed to:', newMinimized);
        return { isChatMinimized: newMinimized };
      });
    },
    
    setChatMinimized: (minimized: boolean) => {
      set({ isChatMinimized: minimized });
    },
    
    toggleBottomSheet: () => {
      set((state) => ({ isBottomSheetOpen: !state.isBottomSheetOpen }));
    },
    
    setEventModalOpen: (open: boolean) => {
      set({ isEventModalOpen: open });
    },
    
    // Event actions
    setPlannedEvents: (events: PlannedEvent[]) => {
      set({ plannedEvents: events });
    },
    
    addPlannedEvent: (event: PlannedEvent) => {
      set((state) => ({ 
        plannedEvents: [...state.plannedEvents, event] 
      }));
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
    
    // Weather actions
    setWeatherData: (data: WeatherData) => {
      set({ weatherData: data });
    },
    
    setWeatherLoading: (loading: boolean) => {
      set({ isWeatherLoading: loading });
    },
    
    setWeatherError: (error: string | null) => {
      set({ weatherError: error });
    },
    
    fetchWeatherData: async (_forceRefresh: boolean = false) => {
      const { getCurrentDate, setWeatherLoading, setWeatherData, setWeatherError } = get();
      
      console.log('🌤️ Fetching weather data...');
      setWeatherLoading(true);
      setWeatherError(null);
      
      try {
        const currentDate = getCurrentDate();
        console.log('📅 Current date:', currentDate);
        const url = `/api/v1/weather/date/${currentDate}?location=Hong Kong`;
        console.log('🔗 Weather URL:', url);
        
        const response = await fetch(url);
        console.log('📡 Weather response status:', response.status);
        
        if (!response.ok) {
          throw new Error(`Weather API error: ${response.status}`);
        }
        
        const responseData = await response.json();
        console.log('📊 Weather response received:', responseData);
        
        // Extract the actual weather data from the response
        const weatherData = responseData.data;
        console.log('📊 Extracted weather data:', weatherData);
        
        // Map the API response to our WeatherData interface
        const mappedWeatherData = {
          temperature: weatherData.temperature || 0,
          condition: weatherData.condition || 'Unknown',
          humidity: weatherData.humidity || 0,
          windSpeed: weatherData.wind_speed || 0,
          uvIndex: weatherData.uv_index || 0,
          warning: weatherData.warning
        };
        
        console.log('📊 Mapped weather data:', mappedWeatherData);
        setWeatherData(mappedWeatherData);
        console.log('✅ Weather data set successfully');
      } catch (error) {
        console.error('❌ Weather fetch error:', error);
        setWeatherError(error instanceof Error ? error.message : 'Failed to fetch weather data');
      } finally {
        setWeatherLoading(false);
      }
    },
    
    
    // Utility functions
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
    
    initializeMobileDetection: () => {
      const checkMobile = () => {
        const isMobile = window.innerWidth < 768;
        get().setMobile(isMobile);
      };
      
      checkMobile();
      window.addEventListener('resize', checkMobile);
      
      // Return cleanup function
      return () => {
        window.removeEventListener('resize', checkMobile);
      };
    },
    
    cleanup: () => {
      // Cleanup any resources if needed
      set({
        isWeatherLoading: false
      });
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
      const plannedEvent = mapEventToPlanned(eventData, plannedEvents, getCurrentDate());
      addPlannedEvent(plannedEvent);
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
  };
});
