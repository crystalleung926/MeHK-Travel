import React, { useState } from 'react';
import { useParams } from 'react-router-dom';

const EventDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [isAddedToItinerary, setIsAddedToItinerary] = useState(false);

  // Using the id parameter to fetch event data (simulated)
  const eventData = {
    id: parseInt(id || '1'),
    title: 'Hong Kong Wine & Dine Festival',
    description: '香港美酒佳餚巡禮是亞洲區內首屈一指的美食及美酒盛事，匯聚世界各地的頂級美酒佳餚。',
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800',
    date: '2025-10-25 - 2025-10-28',
    time: '12:00 - 22:00',
    location: 'Central Harbourfront Event Space',
    venue: '中環海濱活動空間',
    isOutdoor: true,
    ticketPrice: 'HK$150 - HK$800',
    organizer: 'Hong Kong Tourism Board'
  };

  return (
    <div className="page-container">
      {/* Hero Image */}
      <div className="event-hero">
        <img src={eventData.image} alt={eventData.title} className="hero-image" />
        <div className="hero-overlay">
          <h1 className="hero-title">{eventData.title}</h1>
        </div>
      </div>

      {/* Event Info */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">ℹ️</span>
          活動資訊
        </h2>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-icon">📅</span>
            <div>
              <strong>日期</strong>
              <p>{eventData.date}</p>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">⏰</span>
            <div>
              <strong>時間</strong>
              <p>{eventData.time}</p>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">📍</span>
            <div>
              <strong>地點</strong>
              <p>{eventData.venue}</p>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">🎫</span>
            <div>
              <strong>票價</strong>
              <p>{eventData.ticketPrice}</p>
            </div>
          </div>
        </div>
        <p className="event-description">{eventData.description}</p>
      </section>

      {/* Venue Type */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🏢</span>
          場地屬性
        </h2>
        <div className="venue-info">
          <span className={`venue-badge ${eventData.isOutdoor ? 'outdoor' : 'indoor'}`}>
            {eventData.isOutdoor ? '🌤️ 戶外活動' : '🏠 室內活動'}
          </span>
          <p>
            {eventData.isOutdoor 
              ? '此為戶外活動，請留意天氣變化並準備適當衣物。'
              : '此為室內活動，不受天氣影響。'
            }
          </p>
        </div>
      </section>

      {/* Weather Risk */}
      {eventData.isOutdoor && (
        <section className="glass-card weather-risk">
          <h2 className="section-title">
            <span className="icon">🌦️</span>
            天氣風險卡
          </h2>
          <div className="weather-card">
            <div className="weather-nowcast">
              <h3>2小時預報</h3>
              <div className="weather-info">
                <span className="weather-icon">☀️</span>
                <span className="weather-desc">晴朗，無降雨</span>
              </div>
            </div>
            <div className="weather-alerts">
              <h4>天氣警告</h4>
              <p className="no-alerts">目前無特別天氣警告</p>
            </div>
          </div>
        </section>
      )}

      {/* Ticketing */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🎫</span>
          票務整合
        </h2>
        <div className="ticket-actions">
          <button className="btn-primary">URBTIX 購票</button>
          <button className="btn-secondary">場館官網</button>
        </div>
        <p className="ticket-note">建議提前購票以免向隅</p>
      </section>

      {/* Transportation */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🚌</span>
          到離場建議
        </h2>
        <div className="transport-info">
          <div className="transport-tip">
            <strong>最佳到場時間：</strong>活動開始前30分鐘
          </div>
          <div className="transport-tip">
            <strong>建議交通：</strong>港鐵中環站 A 出口，步行 5 分鐘
          </div>
          <div className="transport-tip">
            <strong>離場提醒：</strong>活動結束前 15 分鐘開始分批離場可避開人潮
          </div>
        </div>
      </section>

      {/* Action Buttons */}
      <div className="action-buttons">
        <button 
          className={`btn-action ${isAddedToItinerary ? 'added' : ''}`}
          onClick={() => setIsAddedToItinerary(!isAddedToItinerary)}
        >
          <span className="icon">{isAddedToItinerary ? '✅' : '➕'}</span>
          {isAddedToItinerary ? '已加入行程' : '加入行程'}
        </button>
        <button className="btn-action">
          <span className="icon">📤</span>
          分享活動
        </button>
      </div>
    </div>
  );
};

export default EventDetail;
