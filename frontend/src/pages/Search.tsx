import React, { useState } from 'react';

const Search: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches] = useState([
    'Art Basel',
    '音樂節',
    'Central',
    '免費活動',
    '週末活動'
  ]);

  const searchSuggestions = [
    { type: 'event', name: 'Hong Kong Wine & Dine Festival', icon: '🍷' },
    { type: 'venue', name: 'Hong Kong Convention Centre', icon: '🏢' },
    { type: 'location', name: 'Central District', icon: '📍' },
    { type: 'event', name: 'Art Basel Hong Kong', icon: '🎨' }
  ];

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
          <button className="filter-chip">本週末</button>
          <button className="filter-chip">免費活動</button>
          <button className="filter-chip">戶外活動</button>
          <button className="filter-chip">中環區</button>
          <button className="filter-chip">文化藝術</button>
        </div>
      </section>

      {/* Search Suggestions */}
      {searchQuery && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">💡</span>
            搜尋建議
          </h2>
          <div className="suggestions-list">
            {searchSuggestions
              .filter(suggestion => 
                suggestion.name.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((suggestion, index) => (
                <div key={index} className="suggestion-item">
                  <span className="suggestion-icon">{suggestion.icon}</span>
                  <div className="suggestion-content">
                    <span className="suggestion-name">{suggestion.name}</span>
                    <span className="suggestion-type">{suggestion.type}</span>
                  </div>
                </div>
              ))
            }
          </div>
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
                onClick={() => setSearchQuery(search)}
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
          <div className="popular-item">
            <span className="rank">1</span>
            <span className="search-term">Wine & Dine Festival</span>
          </div>
          <div className="popular-item">
            <span className="rank">2</span>
            <span className="search-term">Art Basel</span>
          </div>
          <div className="popular-item">
            <span className="rank">3</span>
            <span className="search-term">Dragon Boat Festival</span>
          </div>
          <div className="popular-item">
            <span className="rank">4</span>
            <span className="search-term">Central District</span>
          </div>
          <div className="popular-item">
            <span className="rank">5</span>
            <span className="search-term">免費活動</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Search;
