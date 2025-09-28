import type { PlannedEvent } from '../stores/aiPlannerStore';
import type { EventData } from '../components/event/EventCard';

/**
 * Convert EventFormData to PlannedEvent
 * @param formData - Form data from event creation
 * @param plannedEvents - Current planned events for sequence numbering
 * @param currentDate - Current date string
 * @returns PlannedEvent object
 */
export const convertFormDataToPlanned = (
  formData: any, 
  plannedEvents: PlannedEvent[], 
  currentDate: string
): PlannedEvent => {
  return {
    id: formData.id || `event_${Date.now()}`,
    name: formData.name,
    description: formData.description,
    location: formData.location,
    startTime: formData.startTime,
    endTime: formData.endTime,
    date: currentDate,
    coordinates: formData.coordinates,
    weatherRisk: 'low' as const,
    isIndoor: formData.isIndoor || false,
    sequenceNumber: plannedEvents.length + 1,
    // Add other required fields with defaults
    event_type: formData.event_type || 'general',
    category: formData.category || 'other',
    price: formData.price || '0',
    url: formData.url || '',
    image: formData.image || '',
    isFree: formData.isFree || false,
    isOutdoor: formData.isOutdoor || false
  };
};

/**
 * Convert MapSearch data to PlannedEvent
 * @param searchData - Map search result data
 * @param plannedEvents - Current planned events for sequence numbering
 * @param currentDate - Current date string
 * @returns PlannedEvent object
 */
export const convertMapSearchToPlanned = (
  searchData: any, 
  plannedEvents: PlannedEvent[], 
  currentDate: string
): PlannedEvent => {
  console.log('🔍 Converting MapSearch data to PlannedEvent:', searchData);
  
  const plannedEvent = {
    id: `search_${Date.now()}`,
    name: searchData.name,
    description: `Visit ${searchData.name}`,
    location: searchData.location,
    date: currentDate,
    startTime: searchData.startTime || '12:00',
    endTime: searchData.endTime || '13:00',
    price: '0',
    event_type: searchData.event_type || 'general',
    category: searchData.category || 'general',
    url: '',
    image: '',
    isFree: true,
    isOutdoor: false,
    coordinates: searchData.coordinates,
    weatherRisk: 'low' as const,
    isIndoor: true,
    sequenceNumber: plannedEvents.length + 1
  };
  
  console.log('✅ Converted PlannedEvent:', plannedEvent);
  return plannedEvent;
};

/**
 * Convert EventData to PlannedEvent with smart scheduling
 * @param ev - EventData from API or CSV
 * @param plannedEvents - Current planned events for sequence numbering
 * @param currentDate - Current date string
 * @returns PlannedEvent object
 */
export const mapEventToPlanned = (
  ev: EventData, 
  plannedEvents: PlannedEvent[], 
  currentDate: string
): PlannedEvent => {
  // Parse the date from YYYY/MM/DD format
  let eventDate = '';
  if (ev.date_start && ev.date_start.includes('/')) {
    const [year, month, day] = ev.date_start.split('/');
    eventDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  } else {
    eventDate = currentDate; // fallback to current date
  }

  // Smart time scheduling
  let startTime = ev.time_start || '10:00';
  let endTime = ev.time_end || '11:00';
  
  if (!ev.time_start) {
    // Get events for the same date to calculate smart scheduling
    const sameDayEvents = plannedEvents.filter(event => event.date === eventDate);
    if (sameDayEvents.length === 0) {
      // First event of the day - default to 10:00 AM
      startTime = '10:00';
      endTime = '11:00';
    } else {
      // Find the latest end time and use it as the start time
      const latestEndTime = sameDayEvents.reduce((latest: string, event: any) => {
        const eventEndTime = event.endTime || event.time || '11:00';
        return eventEndTime > latest ? eventEndTime : latest;
      }, '09:00');
      
      // Use the latest end time as start time, and add 1 hour for end time
      startTime = latestEndTime;
      const [hours] = latestEndTime.split(':').map(Number);
      const nextHour = hours + 1;
      const nextHourStr = nextHour.toString().padStart(2, '0');
      endTime = `${nextHourStr}:00`;
    }
  } else if (!ev.time_end) {
    // If start time is provided but no end time, calculate end time
    const [hours] = startTime.split(':').map(Number);
    const endHour = hours + 1;
    const endHourStr = endHour.toString().padStart(2, '0');
    endTime = `${endHourStr}:00`;
  }
  
  // Validate that start time is not later than end time
  const startMinutes = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
  const endMinutes = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
  
  if (startMinutes >= endMinutes) {
    // If start time is same or later than end time, add 1 hour to end time
    const [hours] = startTime.split(':').map(Number);
    const endHour = hours + 1;
    const endHourStr = endHour.toString().padStart(2, '0');
    endTime = `${endHourStr}:00`;
  }

  // Determine if it's an outdoor event based on event type
  const outdoorEventTypes = ['sports', 'outdoor', 'nature', 'hiking', 'beach', 'park'];
  const isOutdoor = outdoorEventTypes.includes(ev.event_type.toLowerCase());

  return {
    id: ev.event_id || `event_${Date.now()}`,
    name: ev.event_name,
    description: ev.description || '',
    location: ev.location,
    date: eventDate,
    startTime: startTime,
    endTime: endTime,
    price: (ev.price || 0).toString(), // Convert to string
    event_type: ev.event_type,
    url: ev.url || '',
    image: '',
    isFree: ev.price === 0,
    isOutdoor: isOutdoor,
    isIndoor: !isOutdoor,
    coordinates: ev.coordinates ? { x: ev.coordinates.x, y: ev.coordinates.y } : undefined,
    weatherRisk: 'low' as const,
    sequenceNumber: plannedEvents.length + 1
  };
};
