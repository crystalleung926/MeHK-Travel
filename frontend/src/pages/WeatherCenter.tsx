import React from 'react';

const WeatherCenter: React.FC = () => {
  const currentWeather = {
    temperature: 28,
    condition: 'Partly Cloudy',
    humidity: 75,
    windSpeed: 15,
    uvIndex: 6
  };

  const hourlyForecast = [
    { time: '14:00', temp: 28, rain: 10, icon: '⛅' },
    { time: '15:00', temp: 29, rain: 20, icon: '🌦️' },
    { time: '16:00', temp: 27, rain: 60, icon: '🌧️' },
    { time: '17:00', temp: 26, rain: 40, icon: '🌦️' },
    { time: '18:00', temp: 25, rain: 15, icon: '⛅' }
  ];

  const alerts = [
    {
      type: 'thunderstorm',
      level: 'amber',
      title: '雷暴警告',
      message: '預計下午4-6時有雷暴，請注意安全',
      icon: '⚡'
    }
  ];

  const rainBackupSuggestions = [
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

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span className="icon">⛅</span>
          天氣中心
        </h1>
        <p className="page-subtitle">活動天氣資訊</p>
      </div>

      {/* Current Weather */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🌡️</span>
          現時天氣
        </h2>
        <div className="current-weather">
          <div className="weather-main">
            <span className="temperature">{currentWeather.temperature}°C</span>
            <span className="condition">{currentWeather.condition}</span>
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
                  <span className="alert-icon">{alert.icon}</span>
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
