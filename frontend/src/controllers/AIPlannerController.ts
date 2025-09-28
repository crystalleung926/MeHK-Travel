import type { Event as EventType } from '../models/Event';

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

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AIPlannerState {
  startDate: string;
  endDate: string;
  currentDay: number; // 1-based day index
  totalDays: number;
  isMobile: boolean;
  isChatOpen: boolean;
  isChatMinimized: boolean;
  isBottomSheetOpen: boolean;
  plannedEvents: PlannedEvent[];
  weatherData: WeatherData;
  chatMessages: ChatMessage[];
  chatInput: string;
  isChatLoading: boolean;
  isWeatherLoading: boolean;
  weatherError: string | null;
  isEventModalOpen: boolean;
  chatStatus: string; // Current tool status or processing status
}

export class AIPlannerController {
  private state: AIPlannerState;
  private listeners: Array<(state: AIPlannerState) => void> = [];
  private weatherCache: Map<string, { data: WeatherData; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  constructor() {
    // Get today's date in YYYY-MM-DD format
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];
    
    // Set default date range (today to 3 days from now)
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + 2);
    const endDateString = endDate.toISOString().split('T')[0];
    
    this.state = {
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
      chatMessages: [],
      chatInput: '',
      isChatLoading: false,
      isWeatherLoading: false,
      weatherError: null,
      isEventModalOpen: false,
      chatStatus: ''
    };

    this.initializeMobileDetection();
    this.initializeWeatherData();
    this.initializeEventsData();
  }

  // Subscribe to state changes
  subscribe(listener: (state: AIPlannerState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Get current state
  getState(): AIPlannerState {
    return { ...this.state };
  }

  // Update state and notify listeners
  private setState(updates: Partial<AIPlannerState>): void {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }

  // Initialize mobile detection
  private initializeMobileDetection(): void {
    const checkMobile = () => {
      const isMobile = window.innerWidth < 768;
      this.setState({ 
        isMobile,
        isChatMinimized: isMobile // Desktop: chat visible, Mobile: chat hidden
      });
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
  }

  // Initialize data from APIs
  private async initializeWeatherData(): Promise<void> {
    await this.fetchWeatherData();
  }

  private async initializeEventsData(): Promise<void> {
    await this.fetchPlannedEvents();
  }

  // Weather data fetching with caching
  async fetchWeatherData(forceRefresh: boolean = false): Promise<void> {
    const currentDate = this.getCurrentDate();
    const cacheKey = `weather_${currentDate}`;
    
    // Check cache first (unless force refresh)
    if (!forceRefresh && this.weatherCache.has(cacheKey)) {
      const cached = this.weatherCache.get(cacheKey)!;
      const now = Date.now();
      
      // Check if cache is still valid (within 30 minutes)
      if (now - cached.timestamp < this.CACHE_DURATION) {
        this.setState({ weatherData: cached.data });
        return;
      } else {
        // Cache expired, remove it
        this.weatherCache.delete(cacheKey);
      }
    }

    console.log('🌤️ Fetching fresh weather data for', currentDate);
    this.setState({ isWeatherLoading: true, weatherError: null });

    try {
      const weatherUrl = `/api/v1/weather/date/${currentDate}?location=Hong Kong`;
      const warningsUrl = '/api/v1/weather/warnings';
      console.log('🔗 Weather URL:', weatherUrl);
      
      const [weatherResponse, warningsResponse] = await Promise.all([
        fetch(weatherUrl),
        fetch(warningsUrl)
      ]);

      console.log('📡 Weather response status:', weatherResponse.status);
      console.log('📡 Warnings response status:', warningsResponse.status);

      if (!weatherResponse.ok || !warningsResponse.ok) {
        throw new Error(`Failed to fetch weather data: ${weatherResponse.status} ${warningsResponse.status}`);
      }

      const weatherData = await weatherResponse.json();
      const warningsData = await warningsResponse.json();

      // Parse the FlaskResponse.success structure
      const weather = weatherData.success ? weatherData.data : weatherData;
      const warnings = warningsData.success ? warningsData.data.warnings : [];

      const weatherInfo: WeatherData = {
        temperature: weather.temperature || 0,
        condition: weather.condition || 'Unknown',
        humidity: weather.humidity || 0,
        windSpeed: weather.wind_speed || 0,
        uvIndex: weather.uv_index || 0,
        warning: warnings && warnings.length > 0 ? {
          type: warnings[0].type || 'Warning',
          message: warnings[0].message || 'Weather warning'
        } : undefined
      };

      // Cache the weather data
      this.weatherCache.set(cacheKey, {
        data: weatherInfo,
        timestamp: Date.now()
      });

      console.log('✅ Weather data cached for', currentDate);
      this.setState({ weatherData: weatherInfo });
    } catch (error) {
      console.error('❌ Weather fetch error:', error);
      this.setState({ 
        weatherError: error instanceof Error ? error.message : 'Failed to fetch weather data' 
      });
    } finally {
      this.setState({ isWeatherLoading: false });
    }
  }

  // Events data fetching
  async fetchPlannedEvents(): Promise<void> {
    try {
      // TODO: Replace with actual API call when events API is available
      // const response = await fetch('/api/v1/events/planned');
      // const events = await response.json();
      // this.setState({ plannedEvents: events });
      
      // For now, keep empty array until events API is implemented
      this.setState({ plannedEvents: [] });
    } catch (error) {
      console.error('Events fetch error:', error);
      // Keep empty array on error
      this.setState({ plannedEvents: [] });
    }
  }

  // Event management
  openEventModal(): void {
    this.setState({ isEventModalOpen: true });
  }

  closeEventModal(): void {
    this.setState({ isEventModalOpen: false });
  }

  async addEvent(eventData: any): Promise<void> {
    try {
      // TODO: Replace with actual API call when events API is available
      // const response = await fetch('/api/v1/events/planned', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(eventData)
      // });
      // const newEvent = await response.json();
      
      // Get current day events and calculate sequence number
      const currentDayEvents = this.getEventsForCurrentDay();
      const newSequenceNumber = this.calculateSequenceNumber(
        eventData.startTime || '12:00',
        currentDayEvents
      );
      
      // For now, add to local state
      const newEvent: PlannedEvent = {
        id: Date.now().toString(),
        name: eventData.name || 'New Event',
        title: eventData.name || 'New Event',
        description: eventData.description || '',
        location: eventData.location || '',
        date: this.getCurrentDate(),
        time: eventData.startTime || '12:00',
        price: eventData.price || '0',
        event_type: eventData.event_type || 'general',
        category: eventData.category || 'general',
        url: eventData.url || '',
        image: eventData.image || '',
        isFree: eventData.isFree || false,
        isOutdoor: eventData.isOutdoor || false,
        startTime: eventData.startTime || '12:00',
        endTime: eventData.endTime || '13:00',
        weatherRisk: 'low', // Default weather risk
        isIndoor: eventData.isIndoor || false,
        coordinates: eventData.coordinates,
        sequenceNumber: newSequenceNumber
      };
      
      // Update sequence numbers for all events on the current day
      const updatedEvents = this.updateEventSequenceNumbers([
        ...this.state.plannedEvents,
        newEvent
      ]);
      
      this.setState({
        plannedEvents: updatedEvents,
        isEventModalOpen: false
      });
    } catch (error) {
      console.error('Add event error:', error);
    }
  }

  async editEvent(eventId: string, eventData: Partial<PlannedEvent>): Promise<void> {
    try {
      // TODO: Replace with actual API call when events API is available
      // const response = await fetch(`/api/v1/events/planned/${eventId}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(eventData)
      // });
      
      // For now, update local state
      const updatedEvents = this.state.plannedEvents.map(event =>
        event.id === eventId ? { ...event, ...eventData } : event
      );
      
      // Recalculate sequence numbers
      const reorderedEvents = this.updateEventSequenceNumbers(updatedEvents);
      
      this.setState({
        plannedEvents: reorderedEvents
      });
    } catch (error) {
      console.error('Edit event error:', error);
    }
  }

  async deleteEvent(eventId: string): Promise<void> {
    try {
      // TODO: Replace with actual API call when events API is available
      // await fetch(`/api/v1/events/planned/${eventId}`, { method: 'DELETE' });
      
      // For now, update local state
      const filteredEvents = this.state.plannedEvents.filter(event => event.id !== eventId);
      
      // Recalculate sequence numbers
      const reorderedEvents = this.updateEventSequenceNumbers(filteredEvents);
      
      this.setState({
        plannedEvents: reorderedEvents
      });
    } catch (error) {
      console.error('Delete event error:', error);
    }
  }

  // Chat management
  async sendChatMessage(): Promise<void> {
    if (!this.state.chatInput.trim() || this.state.isChatLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: this.state.chatInput.trim(),
      timestamp: new Date().toISOString()
    };

    this.setState({
      chatMessages: [...this.state.chatMessages, userMessage],
      chatInput: '',
      isChatLoading: true
    });

    try {
      // Call the real chat API
      const response = await fetch('/api/v1/chat/stream-text-llm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: userMessage.content,
          session_id: this.getSessionId(),
          user_id: 'ai_planner_user'
        })
      });

      if (!response.ok) {
        throw new Error(`Chat API error: ${response.status}`);
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      let aiResponse = '';
      const aiMessageId = (Date.now() + 1).toString();
      
      // Add initial AI message
      const aiMessage: ChatMessage = {
        id: aiMessageId,
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString()
      };

      this.setState({
        chatMessages: [...this.state.chatMessages, aiMessage]
      });

      // Process streaming chunks
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'error') {
                throw new Error(data.message);
              }
              
              // Handle different message types separately
              if (data.type === 'text' && data.content) {
                aiResponse += data.content;
                
                // Update the AI message with accumulated content
                this.setState({
                  chatMessages: this.state.chatMessages.map(msg => 
                    msg.id === aiMessageId 
                      ? { ...msg, content: aiResponse }
                      : msg
                  )
                });
              } else if (data.type === 'status_update' && data.data?.status) {
                // Handle tool status messages as separate status updates
                // Don't accumulate these in the main response
                this.setState({ chatStatus: data.data.status });
              } else if (data.type === 'complete_response' && data.response) {
                // Handle complete response
                aiResponse = data.response;
                this.setState({
                  chatMessages: this.state.chatMessages.map(msg => 
                    msg.id === aiMessageId 
                      ? { ...msg, content: aiResponse }
                      : msg
                  ),
                  chatStatus: '' // Clear status when response is complete
                });
              }
            } catch (parseError) {
              console.warn('Failed to parse streaming chunk:', parseError);
            }
          }
        }
      }

    } catch (error) {
      console.error('Chat API error:', error);
      
      // Add error message
      const errorMessage: ChatMessage = {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`,
        timestamp: new Date().toISOString()
      };

      this.setState({
        chatMessages: [...this.state.chatMessages, errorMessage]
      });
    } finally {
      this.setState({ 
        isChatLoading: false,
        chatStatus: '' // Clear status when loading finishes
      });
    }
  }

  setChatInput(input: string): void {
    this.setState({ chatInput: input });
  }

  private getSessionId(): string {
    // Generate or retrieve session ID for chat continuity
    let sessionId = localStorage.getItem('ai_planner_session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('ai_planner_session_id', sessionId);
    }
    return sessionId;
  }

  clearChatHistory(): void {
    this.setState({ chatMessages: [] });
    // Generate new session ID for fresh conversation
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('ai_planner_session_id', newSessionId);
  }

  // Date range management
  setDateRange(startDate: string, endDate: string): void {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    // Check if we have events that would be lost
    const hasEvents = this.state.plannedEvents.length > 0;
    if (hasEvents) {
      // Show confirmation dialog
      const confirmed = window.confirm(
        `您有 ${this.state.plannedEvents.length} 個已安排的活動。更改日期範圍可能會影響現有活動。是否確定要繼續？`
      );
      if (!confirmed) {
        return; // User cancelled, don't update the date range
      }
    }
    
    this.setState({ 
      startDate, 
      endDate, 
      totalDays,
      currentDay: 1 // Reset to first day
    });
  }

  setCurrentDay(day: number): void {
    if (day >= 1 && day <= this.state.totalDays) {
      this.setState({ currentDay: day });
      // Fetch weather data for the new day (will use cache if available)
      this.fetchWeatherData();
    }
  }

  // Force refresh weather data (bypasses cache)
  refreshWeatherData(): void {
    this.fetchWeatherData(true);
  }

  getCurrentDate(): string {
    const start = new Date(this.state.startDate);
    const currentDate = new Date(start);
    currentDate.setDate(start.getDate() + this.state.currentDay - 1);
    return currentDate.toISOString().split('T')[0];
  }

  getDayDates(): string[] {
    const dates: string[] = [];
    const start = new Date(this.state.startDate);
    
    for (let i = 0; i < this.state.totalDays; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      dates.push(date.toISOString().split('T')[0]);
    }
    
    return dates;
  }

  getEventsForCurrentDay(): PlannedEvent[] {
    const currentDate = this.getCurrentDate();
    return this.state.plannedEvents.filter(event => event.date === currentDate);
  }

  getEventsForDate(date: string): PlannedEvent[] {
    return this.state.plannedEvents.filter(event => event.date === date);
  }

  reorderEvents(reorderedEvents: PlannedEvent[]): void {
    // Update the planned events with the new order
    const currentDate = this.getCurrentDate();
    const otherEvents = this.state.plannedEvents.filter(event => event.date !== currentDate);
    
    this.setState({
      plannedEvents: [...otherEvents, ...reorderedEvents]
    });
  }

  private calculateSequenceNumber(startTime: string, existingEvents: PlannedEvent[]): number {
    const timeToMinutes = (time: string): number => {
      const [hours, minutes] = time.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const newEventTime = timeToMinutes(startTime);
    const sortedEvents = existingEvents
      .filter(event => event.startTime)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    // Find the position where the new event should be inserted
    let sequenceNumber = 1;
    for (const event of sortedEvents) {
      if (timeToMinutes(event.startTime) < newEventTime) {
        sequenceNumber++;
      } else {
        break;
      }
    }

    return sequenceNumber;
  }

  private updateEventSequenceNumbers(events: PlannedEvent[]): PlannedEvent[] {
    // Group events by date
    const eventsByDate = events.reduce((acc, event) => {
      if (!acc[event.date]) {
        acc[event.date] = [];
      }
      acc[event.date].push(event);
      return acc;
    }, {} as Record<string, PlannedEvent[]>);

    // Update sequence numbers for each date
    const updatedEvents: PlannedEvent[] = [];
    Object.values(eventsByDate).forEach(dayEvents => {
      const sortedEvents = dayEvents
        .filter(event => event.startTime)
        .sort((a, b) => {
          const timeToMinutes = (time: string): number => {
            const [hours, minutes] = time.split(':').map(Number);
            return hours * 60 + minutes;
          };
          return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
        });

      sortedEvents.forEach((event, index) => {
        updatedEvents.push({
          ...event,
          sequenceNumber: index + 1
        });
      });

      // Add events without startTime at the end
      dayEvents
        .filter(event => !event.startTime)
        .forEach(event => {
          updatedEvents.push({
            ...event,
            sequenceNumber: sortedEvents.length + 1
          });
        });
    });

    return updatedEvents;
  }

  // UI state management

  toggleChat(): void {
    if (this.state.isMobile) {
      this.setState({ isChatOpen: !this.state.isChatOpen });
    } else {
      this.setState({ isChatMinimized: !this.state.isChatMinimized });
    }
  }

  closeChat(): void {
    if (this.state.isMobile) {
      this.setState({ isChatOpen: false });
    } else {
      this.setState({ isChatMinimized: true });
    }
  }

  toggleBottomSheet(): void {
    this.setState({ isBottomSheetOpen: !this.state.isBottomSheetOpen });
  }

  closeBottomSheet(): void {
    this.setState({ isBottomSheetOpen: false });
  }

  // Utility methods
  getWeatherIcon(isIndoor: boolean): string {
    return isIndoor ? '🏠' : '🌤️';
  }

  getWeatherRiskColor(weatherRisk: 'low' | 'medium' | 'high'): string {
    switch (weatherRisk) {
      case 'low': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  }

  // Cleanup
  destroy(): void {
    this.listeners = [];
  }
}
