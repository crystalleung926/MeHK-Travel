import React, { useState, useMemo } from 'react';
import { events, searchEvents } from '../data/events';

const Search: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState([
    'Art Basel',
    '音樂節',
    'Central',
    '免費活動',
    '週末活動'
  ]);

  // Get search results
  const searchResults = useMemo(() => {
    return searchEvents(searchQuery, events);
  }, [searchQuery]);

  // Quick filter options
  const quickFilters = [
    { label: '本週末', query: '' },
    { label: '免費活動', query: '免費' },
    { label: '戶外活動', query: '' },
    { label: '中環區', query: 'Central' },
    { label: '文化藝術', query: '展覽' },
    { label: '表演', query: '表演' },
  ];

  const handleQuickFilter = (query: string) => {
    setSearchQuery(query);
    if (query && !recentSearches.includes(query)) {
      setRecentSearches([query, ...recentSearches.slice(0, 4)]);
    }
  };

  const handleRecentSearch = (query: string) => {
    setSearchQuery(query);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span className="icon">🔍</span>
          搜尋活動
        </h1>
      </div>

      {/* Search Bar */}
      <section className="glass-card">
        <div className="search-container">
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="搜尋活動、場館或地點..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                className="clear-button"
                onClick={() => setSearchQuery('')}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick Filters */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">⚡</span>
          快篩建議
        </h2>
        <div className="quick-filters">
          {quickFilters.map((filter, index) => (
            <button 
              key={index}
              className="filter-chip"
              onClick={() => handleQuickFilter(filter.query)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      {/* Search Results */}
      {searchQuery && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">📋</span>
            搜尋結果 ({searchResults.length})
          </h2>
          {searchResults.length > 0 ? (
            <div className="search-results">
              {searchResults.map(event => (
                <div key={event.id} className="search-result-item" onClick={() => window.location.href = `/event/${event.id}`}>
                  <img src={event.image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=100'} alt={event.title} className="result-image" />
                  <div className="result-content">
                    <h3 className="result-title">{event.title}</h3>
                    <p className="result-category">
                      <span className="category-badge">{event.category}</span>
                    </p>
                    <p className="result-location">
                      <span className="icon">📍</span>
                      {event.location}
                    </p>
                    <p className="result-date">
                      <span className="icon">📅</span>
                      {event.date}
                    </p>
                    <div className="result-tags">
                      {event.isFree && <span className="tag free-tag">免費</span>}
                      <span className="tag price-tag">HK${event.price}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">🔍</span>
              <p>沒有找到相關活動</p>
              <p className="empty-subtitle">試試其他搜尋關鍵字</p>
            </div>
          )}
        </section>
      )}

      {/* Recent Searches */}
      {!searchQuery && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">🕒</span>
            最近搜尋
          </h2>
          <div className="recent-searches">
            {recentSearches.map((search, index) => (
              <button
                key={index}
                className="recent-search-item"
                onClick={() => handleRecentSearch(search)}
              >
                <span className="icon">🔍</span>
                {search}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular Searches */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🔥</span>
          熱門搜尋
        </h2>
        <div className="popular-searches">
          <div className="popular-item" onClick={() => setSearchQuery('Wine')}>
            <span className="rank">1</span>
            <span className="search-term">香港美酒佳餚巡禮</span>
          </div>
          <div className="popular-item" onClick={() => setSearchQuery('展覽')}>
            <span className="rank">2</span>
            <span className="search-term">中秋綵燈展</span>
          </div>
          <div className="popular-item" onClick={() => setSearchQuery('表演')}>
            <span className="rank">3</span>
            <span className="search-term">魯根斯基鋼琴演奏會</span>
          </div>
          <div className="popular-item" onClick={() => setSearchQuery('Central')}>
            <span className="rank">4</span>
            <span className="search-term">中環活動</span>
          </div>
          <div className="popular-item" onClick={() => setSearchQuery('免費')}>
            <span className="rank">5</span>
            <span className="search-term">免費活動</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Search;
