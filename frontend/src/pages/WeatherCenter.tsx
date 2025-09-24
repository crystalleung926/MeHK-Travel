import React, { useEffect, useState } from 'react';

// ...existing code...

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

type AlertItem = {
  type: string;
  level: string;
  title: string;
  message: string;
  icon?: string;
};

type RainBackupSuggestionItem = {
  title: string;
  category: string;
  location: string;
  icon?: string;
};

const WeatherCenter: React.FC = () => {
  
  // default local data (keeps UI working if backend not available)
  const defaultCurrentWeather: CurrentWeather = {
    temperature: 28,
    condition: 'Partly Cloudy',
    humidity: 75,
    windSpeed: 15,
    uvIndex: 6
  };

  const defaultHourlyForecast: HourlyForecastItem[] = [
    { time: '14:00', temp: 28, rain: 10, icon: '⛅' },
    { time: '15:00', temp: 29, rain: 20, icon: '🌦️' },
    { time: '16:00', temp: 27, rain: 60, icon: '🌧️' },
    { time: '17:00', temp: 26, rain: 40, icon: '🌦️' },
    { time: '18:00', temp: 25, rain: 15, icon: '⛅' }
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

  const defaultRainBackupSuggestions: RainBackupSuggestionItem[] = [
    {
      title: 'Hong Kong Museum of Art',
      category: '文化藝術',
      location: 'Tsim Sha Tsui',
      icon: '🎨'
    },
    {
      title: 'IFC Mall Shopping',
      category: '購物',
      location: 'Central',
      icon: '🛍️'
    },
    {
      title: 'Café Hopping in Sheung Wan',
      category: '餐飲',
      location: 'Sheung Wan',
      icon: '☕'
    }
  ];

  // state
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather>(defaultCurrentWeather);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecastItem[]>(defaultHourlyForecast);
  const [alerts, setAlerts] = useState<AlertItem[]>(defaultAlerts);
  const [rainBackupSuggestions, setRainBackupSuggestions] = useState<RainBackupSuggestionItem[]>(defaultRainBackupSuggestions);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const toOneDecimal = (v: any): number => {
    const n = Number(v);
    return Number.isFinite(n) ? parseFloat(n.toFixed(1)) : 0;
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

        // Derive next 2 hours rain chance from PSR and recent observations
        const psr = (rainfall2h?.summary?.psr_today || '').toLowerCase();
        const psrMap: Record<string, number> = {
          'high': 80,
          'medium high': 65,
          'medium': 50,
          'medium low': 30,
          'low': 15,
        };
        let baseRain = 30;
        for (const key of Object.keys(psrMap)) {
          if (psr.includes(key)) { baseRain = psrMap[key]; break; }
        }
        const maxRecent = Number(rainfall2h?.summary?.max_recent_hour_mm) || 0;
        const boost = maxRecent >= 5 ? 15 : maxRecent >= 1 ? 5 : 0; // light adjustment from observations
        const rainPct = Math.max(0, Math.min(100, baseRain + boost));

        const now = new Date();
        const fmt = (d: Date) => `${d.getHours().toString().padStart(2,'0')}:00`;
        const t0 = fmt(now);
        const t1 = fmt(new Date(now.getTime() + 60 * 60 * 1000));

        const tempBase = toOneDecimal(weather.temperature) || 0;

        setHourlyForecast([
          { time: t0, temp: tempBase, rain: rainPct, icon: rainPct >= 60 ? '🌧️' : (rainPct >= 30 ? '🌦️' : '⛅') },
          { time: t1, temp: Math.max(0, tempBase - 1), rain: Math.max(0, rainPct - 5), icon: rainPct >= 60 ? '🌧️' : (rainPct >= 30 ? '🌦️' : '⛅') },
        ]);

        setAlerts(
          //e.g.
          // [
          //   {
          //       "code": "WTCSGNL",
          //       "name": "Tropical Cyclone Warning Signal",
          //       "type": "Strong Wind Signal No. 3",
          //       "action": "ISSUE",
          //       "issue_time": "2025-09-22T21:40:00+08:00",
          //       "update_time": "2025-09-22T21:40:00+08:00",
          //       "expire_time": "",
          //       "status": "active",
          //       "details": [
          //           "Tropical Cyclone Warning Bulletin",
          //           "Here is the latest Tropical Cyclone Warning Bulletin issued by the Hong Kong Observatory.",
          //           "The Strong Wind Signal, No. 3 is in force.",
          //           "This means that winds with mean speeds of 41 to 62 kilometres per hour are expected.",
          //           "At midnight, Super Typhoon Ragasa was estimated to be about 640 kilometres east-southeast of Hong Kong (near 19.5 degrees north 119.6 degrees east) and is forecast to move west or west-northwest at about 22 kilometres per hour across the northern part of the South China Sea.",
          //           "According to the present forecast, Ragasa will maintain super typhoon intensity and edge towards the coast of Guangdong, and will be closest to the vicinity of the Pearl River Estuary in the morning of Wednesday (24 September).",
          //           "Under the influence of the extensive circulation of Ragasa, local weather will start to deteriorate rapidly later today (23 September). The Observatory will issue the Gale or Storm Signal, No. 8 at 2:20 p.m. today. The “Pre-No.8 Special Announcement” will be issued about 2 hours before the Signal No. 8 to be in force.",
          //           "Depending on the distance between Ragasa and Hong Kong as well as the change in local wind conditions, the Observatory will assess the need of issuing higher Tropical Cyclone Warning Signals in the latter part of tonight to at first of Wednesday.",
          //           "The weather will be persistently adverse on Wednesday. Gale to storm force winds will prevail locally, and winds may reach hurricane force offshore and on high ground. There will be frequent heavy squally showers and thunderstorms. Seas will be very high with swells. Members of the public are advised to stay away from the shoreline and not engage in water sports.",
          //           "Under the influence of significant storm surge, there will be a rise in water level of about 2 metres over coastal areas of Hong Kong in the morning of Wednesday. The maximum water level can generally reach around 3.5 to 4 metres above chart datum, and the water level at Tolo Harbour may even reach 4 to 5 metres above chart datum. Members of the public should take appropriate precautions.",
          //           "(Precautionary Announcements with No. 3 Signal)",
          //           "1. Please complete precautions as soon as possible. Make sure objects likely to be blown away are securely fastened or taken indoors. Check if all windows and doors can be securely locked.",
          //           "2. Drains should now be cleared of leaves and rubbish. People in low-lying areas should take precautions against flooding.",
          //           "3. Owing to storm surge, low-lying areas may have serious flooding or backflow of seawater. Please take precautions, and stay away from dangerous places.",
          //           "4. For safety reasons, it is suggested that all outdoor activities be cancelled. Please provide appropriate assistance to those in need including the elderly and people having difficulty walking.",
          //           "5. Avoid staying in areas exposed to high winds. Drivers using highways and flyovers should be alert to violent gusts.",
          //           "6. Small vessels not yet in typhoon shelters should seek shelter without delay. Use heavy anchors and check that all deck fittings are firmly fastened.",
          //           "7. Listen to radio, watch TV or browse the Hong Kong Observatory's website and mobile app for the latest information on the tropical cyclone."
          //       ],
          //       "subtype": "TC3"
          //   }
          // ]

          (warnings && warnings.length > 0)? warnings.map((w: any) => ({
                type: w.type ?? w.code ?? 'warning',
                level: codeToLevel(w.code ?? w.type ?? '', w.subtype ?? ''),
                title: codeToWarningText(w.code, w.name, w.type),
                message: w.details[2] ?? 'Weather warning',
                icon: codeToWarningIcon(w.code ?? w.type ?? '', w.subtype ?? '')
          })): []
        );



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


  return (
    <div className="page-container">
      
      {loading && <div className="loading">載入天氣中…</div>}
      {error && <div className="error">無法取得天氣: {error}</div>}

      {/* Current Weather */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🌡️</span>
          現時天氣
        </h2>
        <div className="current-weather">
          <div className="weather-main">
            <span className="temperature">{currentWeather.temperature}°C</span>
            <span className="condition">
                <span
                  className="cond-icon"
                  aria-hidden="true"
                  style={{ fontSize: '3rem', marginRight: '0.5rem', verticalAlign: 'middle' }}
                >
                  {conditionToEmoji(currentWeather.condition)}
                </span>
              {/* <span className="cond-text">{currentWeather.condition}</span> */}
            </span>
          </div>
          <div className="weather-details">
            <div className="weather-detail">
              <span className="icon">💧</span>
              <span>濕度 {currentWeather.humidity}%</span>
            </div>
            <div className="weather-detail">
              <span className="icon">💨</span>
              <span>風速 {currentWeather.windSpeed} km/h</span>
            </div>
            <div className="weather-detail">
              <span className="icon">☀️</span>
              <span>紫外線指數 {currentWeather.uvIndex}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Weather Alerts */}
      {alerts.length > 0 && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">⚠️</span>
            天氣警告
          </h2>
          <div className="weather-alerts">
            {alerts.map((alert, index) => (
              <div key={index} className={`alert-card ${alert.level}`}>
                <div className="alert-header">
                  <span className="alert-icon"><img src={alert.icon} alt={alert.title}/></span>
                  <span className="alert-title">{alert.title}</span>
                </div>
                <p className="alert-message">{alert.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2-Hour Nowcast */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🕐</span>
          兩小時預報
        </h2>
        <div className="nowcast-container">
          <div className="hourly-forecast">
            {hourlyForecast.map((hour, index) => (
              <div key={index} className="hour-item">
                <span className="hour-time">{hour.time}</span>
                <span className="hour-icon">{hour.icon}</span>
                <span className="hour-temp">{hour.temp}°</span>
                <div className="rain-bar">
                  <div 
                    className="rain-fill" 
                    style={{ height: `${hour.rain}%` }}
                  ></div>
                </div>
                <span className="rain-percent">{hour.rain}%</span>
              </div>
            ))}
          </div>
          <p className="nowcast-note">降雨機率以百分比顯示</p>
        </div>
      </section>

      {/* Weather Strategy */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🎯</span>
          風險策略
        </h2>
        <div className="weather-strategy">
          <div className="strategy-item">
            <h3>🌧️ 雨天建議</h3>
            <p>建議攜帶雨具，選擇有蓋行人通道路線，或考慮室內活動。</p>
          </div>
          <div className="strategy-item">
            <h3>⚡ 雷暴警告</h3>
            <p>避免戶外活動，如必須外出請遠離高處及空曠地方。</p>
          </div>
          <div className="strategy-item">
            <h3>🌡️ 高溫提醒</h3>
            <p>注意防曬和補充水分，選擇陰涼處休息。</p>
          </div>
        </div>
      </section>

      {/* Rain Backup Suggestions */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🏠</span>
          雨備建議
        </h2>
        <div className="backup-suggestions">
          {rainBackupSuggestions.map((suggestion, index) => (
            <div key={index} className="backup-item">
              <span className="backup-icon">{suggestion.icon}</span>
              <div className="backup-content">
                <h3 className="backup-title">{suggestion.title}</h3>
                <p className="backup-category">{suggestion.category}</p>
                <p className="backup-location">
                  <span className="icon">📍</span>
                  {suggestion.location}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WeatherCenter;
