import { create } from 'zustand';
import { weatherRepository, type WeatherData } from '../repositories/weatherRepository';

interface WeatherCache {
  [key: string]: {
    data: WeatherData;
    timestamp: number;
  };
}

interface WeatherState {
  // State
  weatherData: WeatherData;
  isWeatherLoading: boolean;
  weatherError: string | null;
  weatherCache: WeatherCache;
  
  // Actions
  setWeatherData: (data: WeatherData) => void;
  setWeatherLoading: (loading: boolean) => void;
  setWeatherError: (error: string | null) => void;
  fetchWeatherData: (date: string, location?: string, forceRefresh?: boolean) => Promise<void>;
  getCachedWeatherData: (date: string, location?: string) => WeatherData | null;
  clearCache: () => void;
  cleanup: () => void;
}

// Cache duration: 5 minutes (300000 ms)
const CACHE_DURATION = 5 * 60 * 1000;

export const useWeatherStore = create<WeatherState>((set, get) => ({
  // Initial state
  weatherData: {
    temperature: 0,
    condition: '',
    humidity: 0,
    windSpeed: 0,
    uvIndex: 0
  },
  isWeatherLoading: false,
  weatherError: null,
  weatherCache: {},
  
  // Actions
  setWeatherData: (data: WeatherData) => {
    set({ weatherData: data });
  },
  
  setWeatherLoading: (loading: boolean) => {
    set({ isWeatherLoading: loading });
  },
  
  setWeatherError: (error: string | null) => {
    set({ weatherError: error });
  },

  getCachedWeatherData: (date: string, location: string = 'Hong Kong') => {
    const { weatherCache, setWeatherData } = get();
    const cacheKey = `${date}-${location}`;
    const cached = weatherCache[cacheKey];
    
    if (cached) {
      const isExpired = Date.now() - cached.timestamp > CACHE_DURATION;
      if (!isExpired) {
        console.log('📦 Using cached weather data for:', cacheKey);
        // Update the current weather data in store
        setWeatherData(cached.data);
        return cached.data;
      } else {
        console.log('⏰ Cached weather data expired for:', cacheKey);
        // Remove expired cache entry
        const newCache = { ...weatherCache };
        delete newCache[cacheKey];
        set({ weatherCache: newCache });
      }
    }
    
    return null;
  },
  
  fetchWeatherData: async (date: string, location: string = 'Hong Kong', forceRefresh: boolean = false) => {
    const { setWeatherLoading, setWeatherData, setWeatherError, getCachedWeatherData, weatherCache } = get();
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cachedData = getCachedWeatherData(date, location);
      if (cachedData) {
        setWeatherData(cachedData);
        return;
      }
    }
    
    console.log('🌤️ Fetching weather data...');
    setWeatherLoading(true);
    setWeatherError(null);
    
    try {
      const weatherData = await weatherRepository.fetchWeatherByDate(date, location);
      
      // Cache the data
      const cacheKey = `${date}-${location}`;
      const newCache = {
        ...weatherCache,
        [cacheKey]: {
          data: weatherData,
          timestamp: Date.now()
        }
      };
      
      set({ weatherCache: newCache });
      setWeatherData(weatherData);
      console.log('✅ Weather data fetched and cached successfully');
    } catch (error) {
      console.error('❌ Weather fetch error:', error);
      setWeatherError(error instanceof Error ? error.message : 'Failed to fetch weather data');
    } finally {
      setWeatherLoading(false);
    }
  },

  clearCache: () => {
    set({ weatherCache: {} });
    console.log('🗑️ Weather cache cleared');
  },
  
  cleanup: () => {
    set({
      isWeatherLoading: false,
      weatherError: null
    });
  },
}));