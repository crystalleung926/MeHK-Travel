interface WeatherApiResponse {
  data: {
    temperature: number;
    condition: string;
    humidity: number;
    wind_speed: number;
    uv_index: number;
    warning?: {
      type: string;
      message: string;
    };
  };
}

interface WeatherData {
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

class WeatherRepository {
  private baseUrl = '/api/v1/weather';

  async fetchWeatherByDate(date: string, location: string = 'Hong Kong'): Promise<WeatherData> {
    console.log('🌤️ Fetching weather data for:', { date, location });
    
    const url = `${this.baseUrl}/date/${date}?location=${location}`;
    console.log('🔗 Weather URL:', url);

    const response = await fetch(url);
    console.log('📡 Weather response status:', response.status);

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const responseData: WeatherApiResponse = await response.json();
    console.log('📊 Weather response received:', responseData);

    const weatherData = responseData.data;
    console.log('📊 Extracted weather data:', weatherData);

    const mappedWeatherData: WeatherData = {
      temperature: weatherData.temperature || 0,
      condition: weatherData.condition || 'Unknown',
      humidity: weatherData.humidity || 0,
      windSpeed: weatherData.wind_speed || 0,
      uvIndex: weatherData.uv_index || 0,
      warning: weatherData.warning
    };

    console.log('📊 Mapped weather data:', mappedWeatherData);
    return mappedWeatherData;
  }
}

export const weatherRepository = new WeatherRepository();
export type { WeatherData };
