import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { events, categories, filterEvents } from '../data/events';
import type { Event as EventType } from '../models/Event';

const Discover: React.FC = () => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filters, setFilters] = useState({
    dateRange: { start: '', end: '' },
    location: '',
    isFree: undefined as boolean | undefined,
    isOutdoor: undefined as boolean | undefined,
  });

  // Get filtered events
  const filteredEvents = useMemo(() => {
    return filterEvents(events, {
      category: selectedCategory,
      ...filters
    });
  }, [selectedCategory, filters]);

  // Get featured events (first 6 events)
  const featuredEvents = filteredEvents.slice(0, 6);

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="page-container">
      {/* Featured Section */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">⭐</span>
          {t('discover.featured')}
        </h2>
        <div className="featured-grid">
          {featuredEvents.map((event: EventType) => (
            <div key={event.id} className="event-card" onClick={() => window.location.href = `/event/${event.id}`}>
              <img src={event.image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400'} alt={event.title} className="event-image" />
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
                <p className="event-time">
                  <span className="icon">⏰</span>
                  {event.time}
                </p>
                <div className="event-tags">
                  <span className="tag category-tag">{event.category}</span>
                  {event.isFree && <span className="tag free-tag">{t('common.free')}</span>}
                  <span className="tag price-tag">HK${event.price}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        {filteredEvents.length === 0 && (
          <div className="empty-state">
            <p>{t('discover.noEventsFound')}</p>
          </div>
        )}
      </section>

      {/* Categories */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">📂</span>
          {t('discover.categories')}
        </h2>
        <div className="category-grid">
          {categories.map((category: any) => (
            <button
              key={category.id}
              className={`category-button ${selectedCategory === category.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(category.id)}
            >
              <span className="category-icon">{category.icon}</span>
              <span className="category-name">{category.name}</span>
              <span className="category-count">
                ({category.id === 'all' ? events.length : events.filter(e => e.category === category.id).length})
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Map Section - Using Simple Iframe */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🗺️</span>
          {t('discover.mapSearch')}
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
            {t('discover.openInGoogleMaps')}
          </button>
          <button className="map-control-btn">
            <span className="icon">🔍</span>
            {t('discover.searchNearby')}
          </button>
        </div>
      </section>

      {/* Advanced Filters */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🔍</span>
          {t('discover.advancedFilters')}
        </h2>
        <div className="filter-grid">
          <div className="filter-group">
            <label>{t('discover.filters.startDate')}</label>
            <input 
              type="date" 
              className="form-input"
              value={filters.dateRange.start}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('dateRange', { ...filters.dateRange, start: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label>{t('discover.filters.endDate')}</label>
            <input 
              type="date" 
              className="form-input"
              value={filters.dateRange.end}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('dateRange', { ...filters.dateRange, end: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label>{t('discover.filters.location')}</label>
            <select 
              className="form-select"
              value={filters.location}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('location', e.target.value)}
            >
              <option value="">{t('discover.filters.allLocations')}</option>
              <option value="中環">{t('discover.locations.central')}</option>
              <option value="尖沙咀">{t('discover.locations.tsimShaTsui')}</option>
              <option value="銅鑼灣">{t('discover.locations.causewayBay')}</option>
              <option value="西九">{t('discover.locations.westKowloon')}</option>
            </select>
          </div>
          <div className="filter-group">
            <label>{t('discover.filters.venueType')}</label>
            <div className="checkbox-group">
              <label>
                <input 
                  type="checkbox" 
                  checked={filters.isOutdoor === false}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('isOutdoor', e.target.checked ? false : undefined)}
                /> {t('discover.filters.indoor')}
              </label>
              <label>
                <input 
                  type="checkbox"
                  checked={filters.isOutdoor === true}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('isOutdoor', e.target.checked ? true : undefined)}
                /> {t('discover.filters.outdoor')}
              </label>
            </div>
          </div>
          <div className="filter-group">
            <label>{t('discover.filters.cost')}</label>
            <div className="checkbox-group">
              <label>
                <input 
                  type="checkbox"
                  checked={filters.isFree === true}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('isFree', e.target.checked ? true : undefined)}
                /> {t('discover.filters.free')}
              </label>
              <label>
                <input 
                  type="checkbox"
                  checked={filters.isFree === false}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('isFree', e.target.checked ? false : undefined)}
                /> {t('discover.filters.paid')}
              </label>
            </div>
          </div>
        </div>
        <button 
          className="btn-secondary"
          onClick={() => setFilters({
            dateRange: { start: '', end: '' },
            location: '',
            isFree: undefined,
            isOutdoor: undefined,
          })}
        >
          {t('discover.clearFilters')}
        </button>
      </section>
    </div>
  );
};

export default Discover;
