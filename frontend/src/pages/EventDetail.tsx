import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { events } from '../data/events';

const EventDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isAddedToItinerary, setIsAddedToItinerary] = useState(false);

  // Find the event by ID
  const event = useMemo(() => {
    const eventId = parseInt(id || '0');
    return events.find(e => e.id === eventId);
  }, [id]);

  // If event not found, show error page
  if (!event) {
    return (
      <div className="page-container">
        <div className="error-state">
          <h1>🚫 活動不存在</h1>
          <p>抱歉，找不到您要查看的活動。</p>
          <button className="btn-primary" onClick={() => navigate('/discover')}>
            返回探索頁面
          </button>
        </div>
      </div>
    );
  }

  // Determine if outdoor based on venue or isOutdoor flag
  const isOutdoor = event.isOutdoor || 
    event.location.includes('公園') || 
    event.location.includes('廣場') || 
    event.location.includes('海濱') ||
    event.location.includes('馬場');

  // Weather risk simulation based on outdoor status
  const weatherRisk = isOutdoor ? 'medium' : 'low';

  // Get venue-specific directions
  const getVenueDirections = (location: string) => {
    const venueDirections: { [key: string]: string } = {
      '香港文化中心': '港鐵尖沙咀站 E 出口，步行 5 分鐘',
      '香港大會堂': '港鐵中環站 K 出口，步行 10 分鐘',
      '維多利亞公園': '港鐵天后站 A2 出口，步行 3 分鐘',
      '中環海濱': '港鐵中環站 A 出口，步行 8 分鐘',
      '西九文化區': '港鐵九龍站 E3 出口，步行 10 分鐘',
      '荃灣廣場': '港鐵荃灣站 A1 出口，直達',
      '馬場跑馬地': '港鐵銅鑼灣站 A 出口，步行 15 分鐘',
      '大館': '港鐵中環站 D2 出口，步行 10 分鐘'
    };

    // Find matching venue
    for (const venue in venueDirections) {
      if (location.includes(venue)) {
        return venueDirections[venue];
      }
    }
    return '請查看詳細地址或使用地圖導航';
  };

  // Similar events (same category, excluding current event)
  const similarEvents = events
    .filter(e => e.category === event.category && e.id !== event.id)
    .slice(0, 3);

  const handleAddToItinerary = () => {
    setIsAddedToItinerary(!isAddedToItinerary);
    // Here you would typically save to localStorage or API
    console.log(`Event ${event.id} ${isAddedToItinerary ? 'removed from' : 'added to'} itinerary`);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: event.title,
        text: event.description,
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('活動連結已複製到剪貼板');
    }
  };

  const handleBuyTickets = () => {
    if (event.url) {
      window.open(event.url, '_blank');
    } else {
      alert('票務連結暫時不可用');
    }
  };

  return (
    <div className="page-container">
      {/* Back Button */}
      <div className="back-navigation">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <span className="icon">←</span>
          返回
        </button>
      </div>

      {/* Hero Image */}
      <div className="event-hero">
        <img 
          src={event.image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800'} 
          alt={event.title} 
          className="hero-image" 
        />
        <div className="hero-overlay">
          <h1 className="hero-title">{event.title}</h1>
          <div className="hero-tags">
            <span className="hero-tag category">{event.category}</span>
            {event.isFree ? (
              <span className="hero-tag free">免費入場</span>
            ) : (
              <span className="hero-tag price">HK${event.price}</span>
            )}
          </div>
        </div>
      </div>

      {/* Quick Info Bar */}
      <section className="glass-card quick-info">
        <div className="quick-info-grid">
          <div className="quick-info-item">
            <span className="quick-icon">📅</span>
            <div>
              <span className="quick-label">日期</span>
              <span className="quick-value">{event.date}</span>
            </div>
          </div>
          <div className="quick-info-item">
            <span className="quick-icon">⏰</span>
            <div>
              <span className="quick-label">時間</span>
              <span className="quick-value">{event.time}</span>
            </div>
          </div>
          <div className="quick-info-item">
            <span className="quick-icon">📍</span>
            <div>
              <span className="quick-label">地點</span>
              <span className="quick-value">{event.location}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Event Description */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">ℹ️</span>
          活動詳情
        </h2>
        <div className="event-description">
          <p>{event.description}</p>
        </div>
      </section>

      {/* Venue Information */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🏢</span>
          場地資訊
        </h2>
        <div className="venue-info">
          <div className="venue-type">
            <span className={`venue-badge ${isOutdoor ? 'outdoor' : 'indoor'}`}>
              {isOutdoor ? '🌤️ 戶外場地' : '🏠 室內場地'}
            </span>
          </div>
          <div className="venue-details">
            <h3>{event.location}</h3>
            <p className="venue-description">
              {isOutdoor 
                ? '此為戶外活動場地，請留意天氣變化並穿着合適服裝。建議攜帶雨具以防天氣突變。'
                : '此為室內活動場地，設有空調系統，不受天氣影響。場地設施完善，適合各種活動。'
              }
            </p>
          </div>
        </div>
      </section>

      {/* Weather Risk (only for outdoor events) */}
      {isOutdoor && (
        <section className="glass-card weather-section">
          <h2 className="section-title">
            <span className="icon">🌦️</span>
            天氣提醒
          </h2>
          <div className="weather-card">
            <div className="weather-current">
              <div className="weather-status">
                <span className="weather-icon">☀️</span>
                <div className="weather-info">
                  <span className="weather-temp">28°C</span>
                  <span className="weather-desc">多雲</span>
                </div>
              </div>
              <div className={`weather-risk ${weatherRisk}`}>
                <span className="risk-label">天氣風險</span>
                <span className="risk-level">
                  {weatherRisk === 'low' ? '低風險' : 
                   weatherRisk === 'medium' ? '中等風險' : '高風險'}
                </span>
              </div>
            </div>
            <div className="weather-forecast">
              <h4>未來2小時預報</h4>
              <div className="forecast-items">
                <div className="forecast-item">
                  <span className="forecast-time">14:00</span>
                  <span className="forecast-icon">☀️</span>
                  <span className="forecast-temp">28°</span>
                </div>
                <div className="forecast-item">
                  <span className="forecast-time">15:00</span>
                  <span className="forecast-icon">⛅</span>
                  <span className="forecast-temp">27°</span>
                </div>
                <div className="forecast-item">
                  <span className="forecast-time">16:00</span>
                  <span className="forecast-icon">🌧️</span>
                  <span className="forecast-temp">25°</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Transportation */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🚌</span>
          交通指南
        </h2>
        <div className="transport-info">
          <div className="transport-method">
            <h4>🚇 港鐵</h4>
            <p>{getVenueDirections(event.location)}</p>
          </div>
          <div className="transport-tips">
            <div className="transport-tip">
              <strong>建議到場時間：</strong>活動開始前 30 分鐘
            </div>
            <div className="transport-tip">
              <strong>離場建議：</strong>活動結束前 15 分鐘可分批離場避開人潮
            </div>
          </div>
          <button 
            className="directions-btn"
            onClick={() => window.open(`https://maps.google.com/maps?q=${encodeURIComponent(event.location)}`, '_blank')}
          >
            <span className="icon">🗺️</span>
            在地圖中查看
          </button>
        </div>
      </section>

      {/* Ticketing */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🎫</span>
          票務資訊
        </h2>
        <div className="ticket-info">
          <div className="ticket-price">
            <h3>票價</h3>
            <div className="price-display">
              {event.isFree ? (
                <span className="free-admission">免費入場</span>
              ) : (
                <span className="ticket-price-value">HK${event.price}</span>
              )}
            </div>
          </div>
          {!event.isFree && (
            <div className="ticket-actions">
              <button className="btn-primary ticket-btn" onClick={handleBuyTickets}>
                <span className="icon">🎫</span>
                立即購票
              </button>
              <button className="btn-secondary ticket-btn">
                <span className="icon">🔔</span>
                設定提醒
              </button>
            </div>
          )}
          <div className="ticket-notes">
            <p className="ticket-note">
              📝 {event.isFree ? '免費活動無需預約，建議提前到場' : '建議提前購票以免向隅'}
            </p>
          </div>
        </div>
      </section>

      {/* Similar Events */}
      {similarEvents.length > 0 && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">🎭</span>
            相關活動
          </h2>
          <div className="similar-events">
            {similarEvents.map(similarEvent => (
              <div 
                key={similarEvent.id} 
                className="similar-event-card"
                onClick={() => navigate(`/event/${similarEvent.id}`)}
              >
                <img 
                  src={similarEvent.image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=200'} 
                  alt={similarEvent.title} 
                  className="similar-event-image" 
                />
                <div className="similar-event-content">
                  <h4 className="similar-event-title">{similarEvent.title}</h4>
                  <p className="similar-event-date">{similarEvent.date}</p>
                  <p className="similar-event-location">{similarEvent.location}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Action Buttons */}
      <div className="action-buttons-fixed">
        <button 
          className={`btn-action ${isAddedToItinerary ? 'added' : ''}`}
          onClick={handleAddToItinerary}
        >
          <span className="icon">{isAddedToItinerary ? '✅' : '➕'}</span>
          {isAddedToItinerary ? '已加入行程' : '加入行程'}
        </button>
        <button className="btn-action share-btn" onClick={handleShare}>
          <span className="icon">📤</span>
          分享活動
        </button>
      </div>
    </div>
  );
};

export default EventDetail;
