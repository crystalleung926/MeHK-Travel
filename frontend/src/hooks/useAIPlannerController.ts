import { useEffect, useState } from 'react';
import { AIPlannerController } from '../controllers/AIPlannerController';
import type { AIPlannerState } from '../controllers/AIPlannerController';

export const useAIPlannerController = () => {
  const [controller] = useState(() => new AIPlannerController());
  const [state, setState] = useState<AIPlannerState>(controller.getState());

  useEffect(() => {
    const unsubscribe = controller.subscribe(setState);
    return unsubscribe;
  }, [controller]);

  useEffect(() => {
    return () => controller.destroy();
  }, [controller]);

  return {
    state,
    actions: {
      fetchWeatherData: () => controller.fetchWeatherData(),
      refreshWeatherData: () => controller.refreshWeatherData(),
      openEventModal: () => controller.openEventModal(),
      closeEventModal: () => controller.closeEventModal(),
      addEvent: (eventData: any) => controller.addEvent(eventData),
      editEvent: (eventId: string, eventData?: any) => controller.editEvent(eventId, eventData),
      deleteEvent: (eventId: string) => controller.deleteEvent(eventId),
      sendChatMessage: () => controller.sendChatMessage(),
      setChatInput: (input: string) => controller.setChatInput(input),
      clearChatHistory: () => controller.clearChatHistory(),
      setDateRange: (startDate: string, endDate: string) => controller.setDateRange(startDate, endDate),
      setCurrentDay: (day: number) => controller.setCurrentDay(day),
      getCurrentDate: () => controller.getCurrentDate(),
      getDayDates: () => controller.getDayDates(),
      getEventsForCurrentDay: () => controller.getEventsForCurrentDay(),
      toggleChat: () => controller.toggleChat(),
      closeChat: () => controller.closeChat(),
      toggleBottomSheet: () => controller.toggleBottomSheet(),
      closeBottomSheet: () => controller.closeBottomSheet(),
      getWeatherIcon: (isIndoor: boolean) => controller.getWeatherIcon(isIndoor),
      getWeatherRiskColor: (weatherRisk: 'low' | 'medium' | 'high') => controller.getWeatherRiskColor(weatherRisk)
    }
  };
};
