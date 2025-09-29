import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { events } from '../data/events';

// Types
type CurrentWeather = {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
};

type HourlyForecastItem = {
  time: string;
  temp: number;
  rain: number;
  icon?: string;
};

type WeeklyForecastItem = {
  day: string;
  minTemp: number;
  maxTemp: number;
  icon: string;
};

type AlertItem = {
  type: string;
  level: string;
  title: string;
  message: string;
  icon?: string;
  details?: string[];
};

type RainBackupSuggestionItem = {
  title: string;
  category: string;
  location: string;
  icon?: string;
};

type StrategyItem = {
  title: string;
  description: string;
  emoji?: string;
};

const WeatherCenter: React.FC = () => {
  const { t } = useTranslation();
  
  // default local data (keeps UI working if backend not available)
  const defaultCurrentWeather: CurrentWeather = {
    temperature: 21,
    condition: 'Sunny',
    humidity: 75,
    windSpeed: 15,
    uvIndex: 6
  };

  const defaultHourlyForecast: HourlyForecastItem[] = [
    { time: 'Now', temp: 21, rain: 10, icon: 'sun' },
    { time: '2PM', temp: 22, rain: 20, icon: 'sun' },
    { time: '3PM', temp: 21, rain: 30, icon: 'sun-clouds' },
    { time: '4PM', temp: 21, rain: 40, icon: 'sun-clouds' },
    { time: '5PM', temp: 19, rain: 60, icon: 'sun-clouds-rain' },
    { time: '6PM', temp: 19, rain: 50, icon: 'sun-clouds-rain' },
    { time: '7PM', temp: 18, rain: 40, icon: 'sun-clouds-rain' }
  ];

  const defaultWeeklyForecast: WeeklyForecastItem[] = [
    { day: 'Today', minTemp: 16, maxTemp: 22, icon: 'clouds' },
    { day: 'Friday', minTemp: 12, maxTemp: 19, icon: 'clouds' },
    { day: 'Saturday', minTemp: 14, maxTemp: 21, icon: 'sun' },
    { day: 'Sunday', minTemp: 15, maxTemp: 23, icon: 'sun' },
    { day: 'Monday', minTemp: 15, maxTemp: 25, icon: 'sun' }
  ];

  const defaultAlerts: AlertItem[] = [
    {
      type: 'thunderstorm',
      level: 'amber',
      title: '雷暴警告',
      message: '預計下午4-6時有雷暴，請注意安全',
      icon: '⚡'
    }
  ];


  // state
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather>(defaultCurrentWeather);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecastItem[]>(defaultHourlyForecast);
  const [weeklyForecast, setWeeklyForecast] = useState<WeeklyForecastItem[]>(defaultWeeklyForecast);
  const [alerts, setAlerts] = useState<AlertItem[]>(defaultAlerts);
  const [rainBackupSuggestions, setRainBackupSuggestions] = useState<RainBackupSuggestionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [warningSummaries, setWarningSummaries] = useState<Record<number, string>>({});
  const [strategies, setStrategies] = useState<StrategyItem[] | null>(null);
  const [strategiesLoading, setStrategiesLoading] = useState<boolean>(false);
  const [strategiesError, setStrategiesError] = useState<string | null>(null);
  const [isNightMode, setIsNightMode] = useState<boolean>(false);

  const toOneDecimal = (v: any): number => {
    const n = Number(v);
    return Number.isFinite(n) ? parseFloat(n.toFixed(1)) : 0;
  };

  // Helper function to get weather icon path
  const getWeatherIconPath = (iconName: string): string => {
    // Map weather conditions to available icons
    const iconMap: Record<string, string> = {
      'sun': 'sun',
      'sunny': 'sun',
      'clear': 'sun',
      'clouds': 'clouds',
      'cloudy': 'clouds',
      'overcast': 'clouds',
      'sun-clouds': 'sun-clouds',
      'partly-cloudy': 'sun-clouds',
      'sun-clouds-rain': 'sun-clouds-rain',
      'rain': 'sun-clouds-rain',
      'rainy': 'sun-clouds-rain',
      'shower': 'sun-clouds-rain',
      'clouds-snow': 'clouds-snow',
      'snow': 'clouds-snow',
      'lightning': 'lightning',
      'storm': 'lightning'
    };
    
    const mappedIcon = iconMap[iconName.toLowerCase()] || 'sun';
    return `/weather-icons/${mappedIcon}.png`;
  };

  // Helper function to determine if it's night time
  const checkNightMode = (): boolean => {
    const hour = new Date().getHours();
    return hour < 6 || hour >= 18;
  };

  // Update night mode based on current time
  useEffect(() => {
    setIsNightMode(checkNightMode());
    const interval = setInterval(() => {
      setIsNightMode(checkNightMode());
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  // Check if current weather indicates rain
  const isRaining = (): boolean => {
    const condition = currentWeather.condition?.toLowerCase() || '';
    const hasRainKeywords = condition.includes('rain') || 
                           condition.includes('shower') || 
                           condition.includes('drizzle') ||
                           condition.includes('storm') ||
                           condition.includes('thunder');
    
    // Also check if any hourly forecast shows high rain probability
    const hasHighRainChance = hourlyForecast.some(hour => hour.rain >= 50);
    
    return hasRainKeywords || hasHighRainChance;
  };

  // Get backup suggestions based on weather conditions
  const getBackupSuggestions = () => {
    const raining = isRaining();
    
    if (raining) {
      // If raining, suggest indoor events only
      return events.filter(event => !event.isOutdoor).slice(0, 3);
    } else {
      // If not raining, suggest outdoor events
      return events.filter(event => event.isOutdoor).slice(0, 3);
    }
  };

  // map condition text to an emoji
  const conditionToEmoji = (cond?: string): string => {
    if (!cond) return '❓';
    const s = cond.toLowerCase();
    if (s.includes('thunder') || s.includes('storm')) return '⛈️';
    if (s.includes('rain') || s.includes('shower') || s.includes('drizzle')) return '🌧️';
    if (s.includes('snow') || s.includes('sleet') || s.includes('blizzard')) return '❄️';
    if (s.includes('cloud') || s.includes('overcast')) return '☁️';
    if (s.includes('partly') || s.includes('mix')) return '⛅';
    if (s.includes('clear') || s.includes('sun')) return '☀️';
    if (s.includes('fog') || s.includes('mist') || s.includes('haze')) return '🌫️';
    return '🌡️';
  };

  const codeToWarningIcon = (code: string, subtype: string): string => {
    if(!code) return '❓';
    const c = code;
    if (c.includes('WFIRE')){
      if (subtype === 'WFIREY') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/firey.gif';
      if (subtype === 'WFIRER') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/firer.gif';
    }
    if (c.includes('WFROST')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/frost.gif';
    if (c.includes('WHOT')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/vhot.gif';
    if (c.includes('WCOLD')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/cold.gif';
    if (c.includes('WMSGNL')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/sms.gif';
    if (c.includes('WRAIN')){
      if (subtype === 'WRAINA') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/raina.gif';
      if (subtype === 'WRAINR') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/rainr.gif';
      if (subtype === 'WRAINB') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/rainb.gif';
    }
    if (c.includes('WFNTSA')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/ntfl.gif';
    if (c.includes('WL')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/landslip.gif';
    if (c.includes('WTCSGNL')){
      if (subtype === 'TC1') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc1.gif';
      if (subtype === 'TC3') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc3.gif';
      if (subtype === 'TC8NE') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc8ne.gif';
      if (subtype === 'TC8SE') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc8se.gif';
      if (subtype === 'TC8SW') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc8sw.gif';
      if (subtype === 'TC8NW') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc8nw.gif';
      if (subtype === 'TC9') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc9.gif';
      if (subtype === 'TC10') return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tc10.gif';
    }
    if (c.includes('WTMW')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/tsunami-warn.gif';
    if (c.includes('WTS')) return 'https://www.hko.gov.hk/tc/wxinfo/dailywx/images/ts.gif';

    return '⚠️';
  }

  const codeToWarningText = (code: string, name:string, type: string): string => {
    if(!code) return '❓';
    const c = code;
    if (c.includes('WFIRE') || c.includes('WRAIN')){
      return type + name;
    }
    else if(c.includes('WTCSGNL')){
      return type;
    }
    else{
      return name;
    }
  }

  const codeToLevel = (code: string, subtype: string): string => {
    if(!code) return 'amber';
    const c = code;
    if (c.includes('WFIRE')){
      if (subtype === 'WFIREY') return 'red';
      if (subtype === 'WFIRER') return 'red';
    }
    if (c.includes('WFROST')) return 'red';
    if (c.includes('WHOT')) return 'amber';
    if (c.includes('WCOLD')) return 'amber';
    if (c.includes('WMSGNL')) return 'amber';
    if (c.includes('WRAIN')){
      if (subtype === 'WRAINA') return 'amber';
      if (subtype === 'WRAINR') return 'red';
      if (subtype === 'WRAINB') return 'red';
    }
    if (c.includes('WFNTSA')) return 'red';
    if (c.includes('WL')) return 'red';
    if (c.includes('WTCSGNL')){
      if (subtype === 'TC1') return 'amber';
      if (subtype === 'TC3') return 'amber';
      if (subtype === 'TC8NE') return 'red';
      if (subtype === 'TC8SE') return 'red';
      if (subtype === 'TC8SW') return 'red';
      if (subtype === 'TC8NW') return 'red';
      if (subtype === 'TC9') return 'red';
      if (subtype === 'TC10') return 'red';
    }
    return 'amber';
  }  

  useEffect(() => {
    const controller = new AbortController();
    let intervalId: NodeJS.Timeout | null = null;

    const fetchWeather = async () => {
      setLoading(true);
      setError(null);

      try {
        const weatherUrl = `/api/v1/weather/current?location=Hong Kong`;
        const warningsUrl = '/api/v1/weather/warnings?lang=tc';
        const forecastUrl = '/api/v1/weather/forecast?location=Hong Kong'; 
        const rainfall2hUrl = '/api/v1/weather/rainfall-2h?lang=tc';

        console.log('🔗 Weather URL:', weatherUrl);
        
        const [weatherResponse, warningsResponse, forecastResponse, rainfall2hResponse] = await Promise.all([
          fetch(weatherUrl),
          fetch(warningsUrl),
          fetch(forecastUrl),
          fetch(rainfall2hUrl)
        ]);

        console.log('📡 Weather response status:', weatherResponse.status);
        console.log('📡 Warnings response status:', warningsResponse.status);
        console.log('📡 Forecast response status:', forecastResponse.status);
        console.log('📡 Rainfall-2h response status:', rainfall2hResponse.status);

        if (!weatherResponse.ok || !warningsResponse.ok || !forecastResponse.ok || !rainfall2hResponse.ok) {
          throw new Error(`Failed to fetch weather data: ${weatherResponse.status} ${warningsResponse.status} ${forecastResponse.status} ${rainfall2hResponse.status}`);
        }

        const weatherData = await weatherResponse.json();
        const warningsData = await warningsResponse.json();
        const forecastData = await forecastResponse.json();
        const rainfall2hData = await rainfall2hResponse.json();

        // Parse the FlaskResponse.success structure
        const weather = weatherData.success ? weatherData.data : weatherData;
        const warnings = warningsData.success ? warningsData.data.warnings : [];
        const forecast = forecastData.success ? forecastData.data.forecasts : [];
        const rainfall2h = rainfall2hData.success ? rainfall2hData.data : rainfall2hData;

        console.log('🌤️ Current Weather Data:', weather);
        console.log('⚠️ Warnings Data:', warnings);
        console.log('📅 Forecast Data:', forecast);
        console.log('📅 rainfall2h Data:', rainfall2h);
        
        // Debug forecast data structure
        if (forecast && forecast.length > 0) {
          console.log('📊 First forecast item:', forecast[0]);
          console.log('📊 Forecast data keys:', Object.keys(forecast[0] || {}));
        }
        
        // Debug rainfall data structure
        console.log('🌧️ Rainfall data summary:', rainfall2h?.summary);
        console.log('🌧️ Recent rainfall observations:', rainfall2h?.recent_past_hour);

        // support multiple possible shapes from backend
        setCurrentWeather(
          {
            temperature: toOneDecimal(weather.temperature) || 0,
            condition: weather.condition || 'Unknown',
            humidity: weather.humidity || 0,
            windSpeed: weather.wind_speed || 0,
            uvIndex: weather.uv_index || 0,
          }
        );
        
        const now = new Date();
        // Convert to Hong Kong timezone for consistency with backend
        const hkTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Hong_Kong"}));
        const fmt = (d: Date) => {
          const hour = d.getHours();
          const minute = d.getMinutes();
          if (minute === 0) {
            return hour === 0 ? '12AM' : hour < 12 ? `${hour}AM` : hour === 12 ? '12PM' : `${hour-12}PM`;
          }
          return `${hour.toString().padStart(2,'0')}:${minute.toString().padStart(2,'0')}`;
        };

        const tempBase = toOneDecimal(weather.temperature) || 0;

        // Process rainfall data for hourly forecast display
        const entries: HourlyForecastItem[] = [];
        
        // Extract rain probability from rainfall data
        const psr = (rainfall2h?.summary?.psr_today || '').toLowerCase();
        const psrMap: { [key: string]: number } = {
          'high': 80,
          'medium high': 65,
          'medium': 50,
          'medium low': 30,
          'low': 15,
        };
        let baseRain = 30;
        for (const key in psrMap) {
          if (psr.includes(key)) {
            baseRain = psrMap[key];
            break;
          }
        }
        
        // Add recent rainfall boost
        const maxRecent = rainfall2h?.summary?.max_recent_hour_mm || 0;
        const boost = maxRecent >= 5 ? 15 : maxRecent >= 1 ? 5 : 0;
        const rainPct = Math.max(0, Math.min(100, baseRain + boost));
        
        console.log('🌧️ PSR:', psr, 'Base rain:', baseRain, 'Recent boost:', boost, 'Final rain %:', rainPct);
        
        // Generate 5 data points with 2-hour intervals
        entries.push({ 
          time: 'Now', 
          temp: Math.round(tempBase), 
          rain: Math.round(rainPct), 
          icon: rainPct >= 60 ? 'sun-clouds-rain' : (rainPct >= 30 ? 'sun-clouds' : 'sun')
        });

        // Next 8 hours with calculated values (2-hour intervals)
        for (let i = 1; i <= 4; i++) { // 2, 4, 6, 8 hours
          const dt = new Date(hkTime.getTime() + i * 2 * 60 * 60 * 1000);
          const hour = dt.getHours();
          
          // More realistic temperature variation based on time of day
          let tempVariation = 0;
          if (hour >= 6 && hour < 12) {
            tempVariation = i * 0.3; // Morning warming
          } else if (hour >= 12 && hour < 18) {
            tempVariation = Math.min(2, i * 0.4); // Afternoon peak
          } else if (hour >= 18 && hour < 22) {
            tempVariation = Math.max(-2, 2 - i * 0.5); // Evening cooling
          } else {
            tempVariation = Math.max(-3, -i * 0.3); // Night cooling
          }
          
          // Rain probability decreases over time with some variation
          const rainVariation = Math.floor(10 * (1 + 0.5 * (i % 3)));
          const rain = Math.max(0, Math.min(100, rainPct - (i * 2) + rainVariation));
          
          // Weather conditions based on rain probability
          let icon = 'sun';
          if (rain >= 60) {
            icon = 'sun-clouds-rain';
          } else if (rain >= 40) {
            icon = 'sun-clouds';
          } else if (rain >= 20) {
            icon = 'clouds';
          }
          
          entries.push({ 
            time: fmt(dt), 
            temp: Math.round(tempBase + tempVariation), 
            rain: Math.round(rain), 
            icon 
          });
          
          console.log(`⏰ Generated hour ${i}:`, { 
            time: fmt(dt), 
            temp: Math.round(tempBase + tempVariation), 
            rain: Math.round(rain), 
            icon,
            hour,
            tempVariation,
            rainVariation
          });
        }
        
        console.log('🌧️ Final hourly forecast entries:', entries);
        console.log('🕐 Local time:', now.toLocaleTimeString());
        console.log('🕐 Hong Kong time:', hkTime.toLocaleTimeString());
        console.log('🕐 Generated times:', entries.map(e => e.time));
        setHourlyForecast(entries);

        // Process weekly forecast data
        if (forecast && forecast.length > 0) {
          console.log('🔄 Processing weekly forecast data...');
          const weeklyForecastData: WeeklyForecastItem[] = forecast.slice(0, 5).map((day: any, index: number) => {
            const forecastDate = new Date(day.date);
            const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const dayName = index === 0 ? 'Today' : dayNames[forecastDate.getDay()];
            
            // Map weather condition to icon
            const condition = (day.weather_condition || '').toLowerCase();
            let icon = 'sun';
            if (condition.includes('rain') || condition.includes('shower')) {
              icon = 'sun-clouds-rain';
            } else if (condition.includes('cloud') || condition.includes('overcast')) {
              icon = 'clouds';
            } else if (condition.includes('partly') || condition.includes('few')) {
              icon = 'sun-clouds';
            } else if (condition.includes('snow')) {
              icon = 'clouds-snow';
            } else if (condition.includes('storm') || condition.includes('thunder')) {
              icon = 'lightning';
            }
            
            const processedDay = {
              day: dayName,
              minTemp: Math.round(day.temperature_min || day.temperature_avg || 0),
              maxTemp: Math.round(day.temperature_max || day.temperature_avg || 0),
              icon: icon
            };
            
            console.log(`📅 Processed day ${index}:`, processedDay);
            return processedDay;
          });
          console.log('✅ Setting weekly forecast:', weeklyForecastData);
          setWeeklyForecast(weeklyForecastData);
        } else {
          console.log('⚠️ No forecast data available, using defaults');
        }

        setAlerts(
          (warnings && warnings.length > 0)? warnings.map((w: any) => ({
                type: w.type ?? w.code ?? 'warning',
                level: codeToLevel(w.code ?? w.type ?? '', w.subtype ?? ''),
                title: codeToWarningText(w.code, w.name, w.type),
                message: (Array.isArray(w.details) && w.details.length > 0 ? (w.details[2] || w.details[0]) : 'Weather warning'),
                icon: codeToWarningIcon(w.code ?? w.type ?? '', w.subtype ?? ''),
                details: Array.isArray(w.details) ? w.details.filter((d: any) => typeof d === 'string' && d.trim().length > 0) : []
          })): []
        );

        // Update backup suggestions based on weather conditions
        const backupEvents = getBackupSuggestions();
        const backupSuggestions: RainBackupSuggestionItem[] = backupEvents.map(event => ({
          title: event.title || event.name || 'Event',
          category: event.category || 'entertainment',
          location: event.location,
          icon: event.category === 'culture' ? '🎭' : 
                event.category === 'entertainment' ? '🎪' :
                event.category === 'food' ? '🍽️' :
                event.category === 'sports' ? '⚽' :
                event.category === 'music' ? '🎵' :
                event.category === 'technology' ? '💻' :
                event.category === 'business' ? '💼' : '🎪'
        }));
        setRainBackupSuggestions(backupSuggestions);



      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setError(err.message ?? 'Failed to fetch weather');
          // keep defaults in UI
        }
      } finally {
        setLoading(false);
      }
    };

    // initial load
    fetchWeather();

    // refresh every 5 minutes
    intervalId = setInterval(fetchWeather, 5 * 60 * 1000);

    return () => {
      controller.abort();
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  // Fetch cached AI insights (warning summaries + strategies) from backend
  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setStrategiesLoading(true);
        setStrategiesError(null);
        const res = await fetch('/api/v1/weather/insights?lang=tc');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();
        const data = body?.success ? body.data : body;
        const summaries: string[] = Array.isArray(data?.warning_summaries) ? data.warning_summaries : [];
        const strat = Array.isArray(data?.strategies) ? data.strategies : [];
        // map summaries by index
        const summaryMap: Record<number, string> = {};
        summaries.forEach((s, idx) => { summaryMap[idx] = s; });
        setWarningSummaries(summaryMap);
        setStrategies(strat);
        console.log('🎯 Strategies:', strat); 
        console.log('🎯 Warning Summaries:', summaries); 
      } catch (e: any) {
        setStrategiesError(e?.message || '無法取得AI策略');
      } finally {
        setStrategiesLoading(false);
      }
    };
    if (alerts && alerts.length > 0) {
      fetchInsights();
    }
  }, [alerts]);

  // Removed direct LLM streaming summarize; insights now come from backend cache

  // Removed generateWeatherStrategies - now using cached insights from backend


  return (
    <div className={`weather-page ${isNightMode ? 'night-theme' : 'day-theme'}`}>
      {loading && <div className="loading">載入天氣中…</div>}
      {error && <div className="error">無法取得天氣: {error}</div>}

      <div className="weather-content-container">
        {/* Weather Header */}
        <div className="weather-header">
          <div className="location-info">
            <span className="location-icon">📍</span>
            <span className="location-name">Hong Kong</span>
          </div>
          <div className="date-info">
            <span className="current-date">{new Date().toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}</span>
          </div>
        </div>

        {/* Current Weather Section */}
        <div className="current-weather-section">
        <div className="temperature-display">
          <span className="temperature">{currentWeather.temperature}°</span>
        </div>
        <div className="weather-icon">
          <img 
            src={getWeatherIconPath(currentWeather.condition)} 
            alt={currentWeather.condition}
            className="weather-icon-img"
          />
        </div>
        <div className="weather-condition">
          <span className="condition-text">{currentWeather.condition}</span>
        </div>
        
        {/* Additional Weather Details Card */}
        <div className="weather-details-card">
          <div className="weather-detail-item">
            <div className="detail-icon-container">
              <span className="detail-icon">💨</span>
            </div>
            <div className="detail-text-group">
              <span className="detail-label">{t('weather.windSpeed')}</span>
              <span className="detail-value">{currentWeather.windSpeed} km/h</span>
            </div>
          </div>
          <div className="weather-detail-item">
            <div className="detail-icon-container">
              <span className="detail-icon">☀️</span>
            </div>
            <div className="detail-text-group">
              <span className="detail-label">{t('weather.uvIndex')}</span>
              <span className="detail-value">{currentWeather.uvIndex}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Forecast Section */}
      <div className="hourly-forecast-section">
        <h3 className="section-title">{t('weather.hourlyForecast')}</h3>
        <div className="hourly-forecast-container">
          {hourlyForecast.map((hour, index) => (
            <div key={index} className="hour-item">
              <span className="hour-time">{hour.time}</span>
              <div className="hour-icon">
                <img 
                  src={getWeatherIconPath(hour.icon || 'sunny')} 
                  alt="weather"
                  className="hour-icon-img"
                />
              </div>
              <span className="hour-temp">{hour.temp}°</span>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Forecast Section */}
      <div className="weekly-forecast-section">
        <h3 className="section-title">{t('weather.weeklyForecast')}</h3>
        <div className="weekly-forecast-container">
          {weeklyForecast.map((day, index) => (
            <div key={index} className="day-item">
              <span className="day-name">{day.day}</span>
              <div className="day-icon">
                <img 
                  src={getWeatherIconPath(day.icon)} 
                  alt="weather"
                  className="day-icon-img"
                />
              </div>
              <span className="day-min-temp">{day.minTemp}°</span>
              <div className="temp-bar">
                <div 
                  className="temp-fill" 
                  style={{ 
                    width: `${((day.maxTemp - day.minTemp) / 15) * 100}%`,
                    background: `linear-gradient(to right, #3B82F6, #F59E0B)`
                  }}
                ></div>
              </div>
              <span className="day-max-temp">{day.maxTemp}°</span>
            </div>
          ))}
        </div>
      </div>

      {/* Weather Alerts */}
      {alerts.length > 0 && (
        <div className="weather-alerts-section">
          <h3 className="alerts-title">Weather Alerts</h3>
          <div className="alerts-container">
            {alerts.map((alert: AlertItem, index: number) => (
              <div key={index} className={`alert-card ${alert.level}`}>
                <div className="alert-header">
                  <span className="alert-icon">
                    {alert.icon && <img src={alert.icon} alt={alert.title}/>}
                  </span>
                  <span className="alert-title">{alert.title}</span>
                </div>
                <p className="alert-message">
                  {warningSummaries[index] ?? alert.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weather Strategy */}
      {strategies && strategies.length > 0 && (
        <div className="weather-strategy-section">
          <h3 className="section-title">{t('weather.riskStrategy')}</h3>
          <div className="strategy-container">
            {strategiesLoading && (
              <div className="strategy-item"><p>AI 正在生成策略…</p></div>
            )}
            {strategiesError && (
              <div className="strategy-item"><p style={{ color: '#dc2626' }}>無法產生風險策略：{strategiesError}</p></div>
            )}
            {(!strategiesLoading && !strategiesError && strategies && strategies.length > 0) && (
              strategies.slice(0,3).map((s, idx) => (
                <div key={idx} className="strategy-item">
                  <h4>{s.emoji ? `${s.emoji} ` : ''}{s.title}</h4>
                  <p>{s.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default WeatherCenter;
