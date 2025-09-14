import React, { useState } from 'react';

interface ItineraryEvent {
  id: number;
  title: string;
  date: string;
  time: string;
  location: string;
  image: string;
  isOutdoor: boolean;
  weatherRisk: 'low' | 'medium' | 'high';
}

const Itinerary: React.FC = () => {
  const [viewMode, setViewMode] = useState<'day' | 'list'>('day');
  const [selectedDate, setSelectedDate] = useState('2025-10-25');

  const itineraryEvents: ItineraryEvent[] = [
    {
      id: 1,
      title: 'Hong Kong Wine & Dine Festival',
      date: '2025-10-25',
      time: '14:00 - 18:00',
      location: 'Central Harbourfront',
      image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=300',
      isOutdoor: true,
      weatherRisk: 'low'
    },
    {
      id: 2,
      title: 'Art Basel Hong Kong',
      date: '2025-10-25',
      time: '19:00 - 22:00',
      location: 'Convention Centre',
      image: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=300',
      isOutdoor: false,
      weatherRisk: 'low'
    },
    {
      id: 3,
      title: 'Dragon Boat Festival',
      date: '2025-10-26',
      time: '10:00 - 16:00',
      location: 'Victoria Harbour',
      image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300',
      isOutdoor: true,
      weatherRisk: 'medium'
    }
  ];

  const getEventsForDate = (date: string) => {
    return itineraryEvents.filter(event => event.date === date);
  };

  const getWeatherRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return '#34C759';
      case 'medium': return '#FF9500';
      case 'high': return '#FF3B30';
      default: return '#8E8E93';
    }
  };

  const conflicts = [
    {
      eventIds: [1, 2],
      message: '活動時間可能重疊，建議調整行程'
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span className="icon">📅</span>
          我的行程
        </h1>
        <p className="page-subtitle">管理你的活動行程</p>
      </div>

      {/* View Mode Toggle */}
      <section className="glass-card">
        <div className="view-toggle">
          <button 
            className={`toggle-btn ${viewMode === 'day' ? 'active' : ''}`}
            onClick={() => setViewMode('day')}
          >
            <span className="icon">📅</span>
            日程視圖
          </button>
          <button 
            className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <span className="icon">📋</span>
            清單視圖
          </button>
        </div>
      </section>

      {/* Conflict Detection */}
      {conflicts.length > 0 && (
        <section className="glass-card conflict-alert">
          <h2 className="section-title">
            <span className="icon">⚠️</span>
            時間衝突檢測
          </h2>
          <div className="conflicts">
            {conflicts.map((conflict, index) => (
              <div key={index} className="conflict-item">
                <span className="conflict-icon">⚠️</span>
                <p>{conflict.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">📆</span>
            日程安排
          </h2>
          <div className="date-selector">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="date-input"
            />
          </div>
          <div className="day-events">
            {getEventsForDate(selectedDate).map(event => (
              <div key={event.id} className="itinerary-event">
                <div className="event-time">
                  <span className="time">{event.time}</span>
                  <div 
                    className="weather-indicator"
                    style={{ backgroundColor: getWeatherRiskColor(event.weatherRisk) }}
                  >
                    {event.isOutdoor ? '🌤️' : '🏠'}
                  </div>
                </div>
                <div className="event-details">
                  <img src={event.image} alt={event.title} className="event-thumb" />
                  <div className="event-info">
                    <h3 className="event-title">{event.title}</h3>
                    <p className="event-location">
                      <span className="icon">📍</span>
                      {event.location}
                    </p>
                    <div className="event-status">
                      <span className={`status-badge ${event.weatherRisk}`}>
                        天氣風險: {event.weatherRisk === 'low' ? '低' :
                                  event.weatherRisk === 'medium' ? '中' : '高'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="event-actions">
                  <button className="action-btn">✏️</button>
                  <button className="action-btn">🗑️</button>
                </div>
              </div>
            ))}
            {getEventsForDate(selectedDate).length === 0 && (
              <div className="empty-day">
                <p>此日期沒有安排活動</p>
                <button className="btn-primary">新增活動</button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Weather Aware Reordering */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🌦️</span>
          天氣感知重排
        </h2>
        <div className="weather-reorder">
          <div className="weather-suggestion">
            <span className="suggestion-icon">💡</span>
            <div className="suggestion-content">
              <h3>建議調整</h3>
              <p>預計下午有雷雨，建議將戶外活動調整到上午，室內活動安排在下午。</p>
            </div>
            <button className="btn-secondary">自動重排</button>
          </div>
        </div>
      </section>

      {/* Export & Sync */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">📤</span>
          匯出與同步
        </h2>
        <div className="export-options">
          <button className="export-btn">
            <span className="icon">📱</span>
            匯出到日曆
          </button>
          <button className="export-btn">
            <span className="icon">🔗</span>
            分享行程連結
          </button>
          <button className="export-btn">
            <span className="icon">👥</span>
            群組協同
          </button>
        </div>
      </section>

      {/* Group Collaboration */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">👥</span>
          群組協同
        </h2>
        <div className="group-members">
          <div className="member-list">
            <div className="member-item">
              <div className="member-avatar">👤</div>
              <span className="member-name">Alex Chen</span>
              <span className="member-status confirmed">已確認</span>
            </div>
            <div className="member-item">
              <div className="member-avatar">👤</div>
              <span className="member-name">Sarah Wong</span>
              <span className="member-status pending">待確認</span>
            </div>
          </div>
          <div className="meeting-point">
            <h4>集合點</h4>
            <p>📍 中環站 A 出口</p>
            <p>⏰ 13:30</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Itinerary;
