import React, { useState } from 'react';

const Discover: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const featuredEvents = [
    {
      id: 1,
      title: 'Hong Kong Wine & Dine Festival',
      category: '餐飲',
      location: 'Central Harbourfront',
      date: '2025-10-25',
      image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400',
      isFree: false
    },
    {
      id: 2,
      title: 'Art Basel Hong Kong',
      category: '文化藝術',
      location: 'Hong Kong Convention Centre',
      date: '2025-11-15',
      image: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400',
      isFree: false
    },
    {
      id: 3,
      title: 'Dragon Boat Festival',
      category: '節慶',
      location: 'Victoria Harbour',
      date: '2025-06-10',
      image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
      isFree: true
    }
  ];

  const categories = [
    { id: 'all', name: '全部', icon: '🎭' },
    { id: 'culture', name: '文化藝術', icon: '🎨' },
    { id: 'sports', name: '體育', icon: '⚽' },
    { id: 'dining', name: '餐飲', icon: '🍽️' },
    { id: 'exhibition', name: '會展', icon: '🏢' },
    { id: 'festival', name: '節慶', icon: '🎉' }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span className="app-icon">🎪</span>
          Mega Events HK
        </h1>
        <p className="page-subtitle">探索香港精彩活動</p>
      </div>

      {/* Featured Section */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">⭐</span>
          精選與趨勢
        </h2>
        <div className="featured-grid">
          {featuredEvents.map(event => (
            <div key={event.id} className="event-card">
              <img src={event.image} alt={event.title} className="event-image" />
              <div className="event-content">
                <h3 className="event-title">{event.title}</h3>
                <p className="event-location">
                  <span className="icon">📍</span>
                  {event.location}
                </p>
                <p className="event-date">
                  <span className="icon">📅</span>
                  {event.date}
                </p>
                <div className="event-tags">
                  <span className="tag category-tag">{event.category}</span>
                  {event.isFree && <span className="tag free-tag">免費</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">📂</span>
          類別瀏覽
        </h2>
        <div className="category-grid">
          {categories.map(category => (
            <button
              key={category.id}
              className={`category-button ${selectedCategory === category.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(category.id)}
            >
              <span className="category-icon">{category.icon}</span>
              <span className="category-name">{category.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Map Section */}
      <section className="glass-card">
  <h2 className="section-title">
    <span className="icon">🗺️</span>
    地圖檢索
  </h2>
  <div className="map-container">
    <iframe
      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d29532.31334474618!2d114.15017!3d22.284681!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x340400f0d0a8de5f%3A0x8a7d1b8b6e7a4f8a!2sCentral%2C+Hong+Kong!5e0!3m2!1sen!2shk!4v1694123456789!5m2!1sen!2shk"
      width="100%"
      height="400"
      style={{ border: 0, borderRadius: '12px' }}
      allowFullScreen
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      title="Hong Kong Events Map"
    />
  </div>
  <div className="map-controls">
    <button className="map-control-btn" onClick={() => window.open('https://maps.google.com/maps?q=Central+Hong Kong', '_blank')}>
      <span className="icon">📍</span>
      在 Google Maps 中開啟
    </button>
    <button className="map-control-btn">
      <span className="icon">🔍</span>
      搜尋附近
    </button>
  </div>
</section>

      {/* Advanced Filters */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🔍</span>
          高級篩選
        </h2>
        <div className="filter-grid">
          <div className="filter-group">
            <label>日期區間</label>
            <input type="date" className="form-input" />
          </div>
          <div className="filter-group">
            <label>地區</label>
            <select className="form-select">
              <option>港島</option>
              <option>九龍</option>
              <option>新界</option>
            </select>
          </div>
          <div className="filter-group">
            <label>場地類型</label>
            <div className="checkbox-group">
              <label><input type="checkbox" /> 室內</label>
              <label><input type="checkbox" /> 戶外</label>
            </div>
          </div>
          <div className="filter-group">
            <label>費用</label>
            <div className="checkbox-group">
              <label><input type="checkbox" /> 免費</label>
              <label><input type="checkbox" /> 收費</label>
            </div>
          </div>
        </div>
        <button className="btn-primary">應用篩選</button>
      </section>
    </div>
  );
};

export default Discover;
