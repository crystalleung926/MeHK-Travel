import { create } from 'zustand';

export interface EventFormData {
  name: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  price: string;
  event_type: string;
  category: string;
  url: string;
  image: string;
  isFree: boolean;
  isOutdoor: boolean;
  isIndoor: boolean;
  coordinates?: {
    x: number;
    y: number;
  };
}

export interface ExistingEvent {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

interface EventModalState {
  // Form state
  formData: EventFormData;
  timeConflict: string | null;
  errors: Record<string, string>;
  
  // Actions
  setFormData: (data: EventFormData) => void;
  updateFormField: (field: keyof EventFormData, value: string | boolean | { x: number; y: number }) => void;
  validateForm: (existingEvents: ExistingEvent[]) => boolean;
  checkTimeConflict: (startTime: string, endTime: string, existingEvents: ExistingEvent[]) => string | null;
  resetForm: () => void;
  clearErrors: () => void;
  clearTimeConflict: () => void;
  setTimeConflict: (conflict: string | null) => void;
}

const defaultFormData: EventFormData = {
  name: '',
  description: '',
  location: '',
  startTime: '09:00',
  endTime: '10:00',
  price: '0',
  event_type: 'general',
  category: 'general',
  url: '',
  image: '',
  isFree: false,
  isOutdoor: false,
  isIndoor: false,
  coordinates: undefined
};

export const useEventModalStore = create<EventModalState>((set, get) => ({
  // Initial state
  formData: defaultFormData,
  timeConflict: null,
  errors: {},

  // Actions
  setFormData: (data: EventFormData) => {
    set({ formData: data });
  },

  updateFormField: (field: keyof EventFormData, value: string | boolean | { x: number; y: number }) => {
    set((state) => ({
      formData: { ...state.formData, [field]: value },
      errors: state.errors[field] ? { ...state.errors, [field]: '' } : state.errors
    }));
  },

  checkTimeConflict: (startTime: string, endTime: string, existingEvents: ExistingEvent[]): string | null => {
    const timeToMinutes = (time: string): number => {
      const [hours, minutes] = time.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const newStart = timeToMinutes(startTime);
    const newEnd = timeToMinutes(endTime);

    if (newStart >= newEnd) {
      return 'End time must be after start time';
    }

    for (const event of existingEvents) {
      const existingStart = timeToMinutes(event.startTime);
      const existingEnd = timeToMinutes(event.endTime);

      // Check for overlap
      if ((newStart < existingEnd && newEnd > existingStart)) {
        return `Time conflicts with "${event.name}" (${event.startTime} - ${event.endTime})`;
      }
    }

    return null;
  },

  validateForm: (existingEvents: ExistingEvent[]): boolean => {
    const { formData, checkTimeConflict } = get();
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Event name is required';
    }
    if (!formData.location.trim()) {
      newErrors.location = 'Location is required';
    }
    if (!formData.startTime) {
      newErrors.startTime = 'Start time is required';
    }
    if (!formData.endTime) {
      newErrors.endTime = 'End time is required';
    }

    // Check for time conflicts
    const conflict = checkTimeConflict(formData.startTime, formData.endTime, existingEvents);
    if (conflict) {
      newErrors.timeConflict = conflict;
    }

    set({ errors: newErrors });
    return Object.keys(newErrors).length === 0;
  },

  resetForm: () => {
    set({
      formData: defaultFormData,
      errors: {},
      timeConflict: null
    });
  },

  clearErrors: () => {
    set({ errors: {} });
  },

  clearTimeConflict: () => {
    set({ timeConflict: null });
  },

  setTimeConflict: (conflict: string | null) => {
    set({ timeConflict: conflict });
  }
}));
