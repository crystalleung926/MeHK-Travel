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
  const [warningSummaries, setWarningSummaries] = useState<Record<number, string>>({});
  const [summarizingIdx, setSummarizingIdx] = useState<Record<number, boolean>>({});
  const [summaryErrors, setSummaryErrors] = useState<Record<number, string | null>>({});
  const [strategies, setStrategies] = useState<StrategyItem[] | null>(null);
  const [strategiesLoading, setStrategiesLoading] = useState<boolean>(false);
  const [strategiesError, setStrategiesError] = useState<string | null>(null);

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
        const fmt = (d: Date) => `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;

        const tempBase = toOneDecimal(weather.temperature) || 0;

        const entries: HourlyForecastItem[] = [];
        for (let i = 0; i <= 4; i++) { // 0, 30, 60, 90, 120 minutes
          const dt = new Date(now.getTime() + i * 30 * 60 * 1000);
          const temp = Math.max(0, toOneDecimal(tempBase - i * 0.5));
          const rain = Math.max(0, Math.min(100, Math.round(rainPct - i * 3)));
          const icon = rain >= 60 ? '🌧️' : (rain >= 30 ? '🌦️' : '⛅');
          entries.push({ time: fmt(dt), temp, rain, icon });
        }
        setHourlyForecast(entries);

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

  // Auto summarize each warning using only its details array
  useEffect(() => {
    if (!alerts || alerts.length === 0) return;
    alerts.forEach((alert, index) => {
      if (alert.details && alert.details.length > 0) {
        if (!warningSummaries[index] && !summarizingIdx[index]) {
          summarizeSingleAlert(index, alert);
        }
      }
    });
  }, [alerts]);

  const summarizeSingleAlert = async (index: number, alert: AlertItem) => {
    try {
      setSummarizingIdx(prev => ({ ...prev, [index]: true }));
      setSummaryErrors(prev => ({ ...prev, [index]: null }));
      setWarningSummaries(prev => ({ ...prev, [index]: '' }));

      if (!alert.details || alert.details.length === 0) {
        setSummarizingIdx(prev => ({ ...prev, [index]: false }));
        return;
      }
      const detailLines = alert.details.join(' \n ');
      const prompt = `只根據以下天氣警告的 details 陣列內容，用一句簡單中文總結重點，著重實際影響與行動建議：\n${detailLines}`;

      const response = await fetch('/api/v1/chat/stream-text-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: prompt, user_id: 'public', session_id: 'weather-center' })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No stream reader');
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const msg = JSON.parse(line.slice(6));
            if (msg?.type === 'text' && typeof msg.content === 'string') {
              accumulated += msg.content;
              setWarningSummaries(prev => ({ ...prev, [index]: accumulated }));
            } else if (msg?.type === 'response_chunk' && msg?.data?.chunk) {
              accumulated += msg.data.chunk;
              setWarningSummaries(prev => ({ ...prev, [index]: accumulated }));
            } else if (msg?.type === 'complete' && typeof msg.response === 'string') {
              accumulated = msg.response;
              setWarningSummaries(prev => ({ ...prev, [index]: accumulated }));
            } else if (msg?.type === 'complete_response' && typeof msg.content === 'string') {
              accumulated = msg.content;
              setWarningSummaries(prev => ({ ...prev, [index]: accumulated }));
            } else if (msg?.type === 'error') {
              throw new Error(msg?.message || msg?.data?.error || 'Streaming error');
            }
          } catch (_) {
            // ignore malformed lines
          }
        }
      }

      if (accumulated) {
        const oneLine = accumulated.replace(/\s+/g, ' ').trim();
        setWarningSummaries(prev => ({ ...prev, [index]: oneLine }));
      }
    } catch (e: any) {
      setSummaryErrors(prev => ({ ...prev, [index]: e?.message || '無法產生摘要' }));
    } finally {
      setSummarizingIdx(prev => ({ ...prev, [index]: false }));
    }
  };

  const generateWeatherStrategies = async () => {
    try {
      setStrategiesLoading(true);
      setStrategiesError(null);
      setStrategies(null);

      // Build concise context
      const weatherContext = `溫度: ${currentWeather.temperature}°C, 狀況: ${currentWeather.condition}, 濕度: ${currentWeather.humidity}%, 風速: ${currentWeather.windSpeed}km/h, UV: ${currentWeather.uvIndex}`;
      const warningsContext = alerts
        .map((a, i) => {
          const details = (a.details && a.details.length > 0) ? a.details.join(' \n ') : a.message;
          return `#${i+1} ${a.title}\n${details}`;
        })
        .join('\n\n');

      const prompt = `根據以下「天氣現況」與「天氣警告詳情」，提供3項「風險策略」，輸出必須是純 JSON（不要加入任何解說文字），格式如下：\n{\n  "strategies": [\n    { "title": "<短標題>", "description": "<一句至兩句行動建議>", "emoji": "<對應emoji>" },\n    { "title": "...", "description": "...", "emoji": "..." },\n    { "title": "...", "description": "...", "emoji": "..." }\n  ]\n}\n\n請用繁體中文，並確保只有3項。\n\n天氣現況：\n${weatherContext}\n\n天氣警告詳情：\n${warningsContext}`;

      const response = await fetch('/api/v1/chat/stream-text-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: prompt, user_id: 'public', session_id: 'weather-strategy' })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No stream reader');
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const msg = JSON.parse(line.slice(6));
            if (msg?.type === 'text' && typeof msg.content === 'string') {
              accumulated += msg.content;
            } else if (msg?.type === 'response_chunk' && msg?.data?.chunk) {
              accumulated += msg.data.chunk;
            } else if (msg?.type === 'complete' && typeof msg.response === 'string') {
              accumulated = msg.response;
            } else if (msg?.type === 'complete_response' && typeof msg.content === 'string') {
              accumulated = msg.content;
            } else if (msg?.type === 'error') {
              throw new Error(msg?.message || msg?.data?.error || 'Streaming error');
            }
          } catch (_) {
            // ignore malformed
          }
        }
      }

      // Try parse JSON
      const cleaned = accumulated.trim();
      try {
        const data = JSON.parse(cleaned);
        if (data?.strategies && Array.isArray(data.strategies)) {
          const items: StrategyItem[] = data.strategies
            .slice(0, 3)
            .map((s: any) => ({
              title: String(s?.title || '策略'),
              description: String(s?.description || ''),
              emoji: s?.emoji ? String(s.emoji) : undefined
            }));
          setStrategies(items);
        } else {
          throw new Error('Invalid JSON shape');
        }
      } catch (e) {
        // Fallback: split by lines to form simple strategies
        const lines = cleaned.split(/\n+/).filter(l => l.trim().length > 0);
        const items: StrategyItem[] = lines.slice(0, 3).map((l) => ({ title: '風險策略', description: l.trim() }));
        if (items.length > 0) {
          setStrategies(items);
        } else {
          throw new Error('No strategies parsed');
        }
      }
    } catch (e: any) {
      setStrategiesError(e?.message || '無法產生風險策略');
    } finally {
      setStrategiesLoading(false);
    }
  };

  // Trigger strategies generation when alerts/currentWeather available
  useEffect(() => {
    if (!alerts || alerts.length === 0) return;
    generateWeatherStrategies();
  }, [alerts, currentWeather.temperature, currentWeather.condition, currentWeather.humidity, currentWeather.windSpeed, currentWeather.uvIndex]);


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
            {alerts.map((alert: AlertItem, index: number) => (
              <div key={index} className={`alert-card ${alert.level}`}>
                <div className="alert-header">
                  <span className="alert-icon"><img src={alert.icon} alt={alert.title}/></span>
                  <span className="alert-title">{alert.title}</span>
                </div>
                <p className="alert-message">
                  {warningSummaries[index] ?? alert.message}
                  {summarizingIdx[index] && '（AI 總結中…）'}
                  {summaryErrors[index] && (
                    <span style={{ color: '#dc2626', marginLeft: 6 }}>（摘要失敗）</span>
                  )}
                </p>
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
          {strategiesLoading && (
            <div className="strategy-item"><p>AI 正在生成策略…</p></div>
          )}
          {strategiesError && (
            <div className="strategy-item"><p style={{ color: '#dc2626' }}>無法產生風險策略：{strategiesError}</p></div>
          )}
          {(!strategiesLoading && !strategiesError && strategies && strategies.length > 0) ? (
            strategies.slice(0,3).map((s, idx) => (
              <div key={idx} className="strategy-item">
                <h3>{s.emoji ? `${s.emoji} ` : ''}{s.title}</h3>
                <p>{s.description}</p>
              </div>
            ))
          ) : (!strategiesLoading && !strategiesError && (!strategies || strategies.length === 0)) ? (
            <>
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
            </>
          ) : null}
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
