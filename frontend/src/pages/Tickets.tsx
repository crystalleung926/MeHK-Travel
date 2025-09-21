import React, { useState } from 'react';

interface Ticket {
  id: number;
  eventTitle: string;
  venue: string;
  date: string;
  time: string;
  seatInfo: string;
  ticketType: string;
  price: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  qrCode: string;
  reminderSet: boolean;
}

const Tickets: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'current' | 'past'>('current');

  const tickets: Ticket[] = [
    {
      id: 1,
      eventTitle: 'Hong Kong Wine & Dine Festival',
      venue: 'Central Harbourfront Event Space',
      date: '2025-10-25',
      time: '14:00',
      seatInfo: '一般入場',
      ticketType: '成人票',
      price: 'HK$250',
      status: 'confirmed',
      qrCode: 'QR_CODE_DATA_1',
      reminderSet: true
    },
    {
      id: 2,
      eventTitle: 'Art Basel Hong Kong',
      venue: 'Hong Kong Convention Centre',
      date: '2025-11-15',
      time: '10:00',
      seatInfo: 'Hall 1A',
      ticketType: 'Preview Day',
      price: 'HK$480',
      status: 'pending',
      qrCode: 'QR_CODE_DATA_2',
      reminderSet: false
    }
  ];

  const upcomingReminders = [
    {
      id: 1,
      eventTitle: 'Hong Kong Wine & Dine Festival',
      reminderType: '取票提醒',
      time: '活動前2小時',
      isActive: true
    },
    {
      id: 2,
      eventTitle: 'Art Basel Hong Kong',
      reminderType: '入場提醒',
      time: '活動前30分鐘',
      isActive: true
    }
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <span className="status-badge confirmed">已確認</span>;
      case 'pending':
        return <span className="status-badge pending">待確認</span>;
      case 'cancelled':
        return <span className="status-badge cancelled">已取消</span>;
      default:
        return null;
    }
  };

  const currentTickets = tickets.filter(ticket => 
    new Date(ticket.date) >= new Date()
  );

  const pastTickets = tickets.filter(ticket => 
    new Date(ticket.date) < new Date()
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span className="icon">🎫</span>
          票券與提醒
        </h1>
        <p className="page-subtitle">管理你的活動票券</p>
      </div>

      {/* Tab Navigation */}
      <section className="glass-card">
        <div className="tab-navigation">
          <button 
            className={`tab-btn ${activeTab === 'current' ? 'active' : ''}`}
            onClick={() => setActiveTab('current')}
          >
            <span className="icon">🎫</span>
            目前票券 ({currentTickets.length})
          </button>
          <button 
            className={`tab-btn ${activeTab === 'past' ? 'active' : ''}`}
            onClick={() => setActiveTab('past')}
          >
            <span className="icon">📋</span>
            過往記錄 ({pastTickets.length})
          </button>
        </div>
      </section>

      {/* Current Tickets */}
      {activeTab === 'current' && (
        <>
          <section className="glass-card">
            <h2 className="section-title">
              <span className="icon">🎫</span>
              我的票券
            </h2>
            <div className="tickets-list">
              {currentTickets.map(ticket => (
                <div key={ticket.id} className="ticket-card">
                  <div className="ticket-header">
                    <h3 className="ticket-title">{ticket.eventTitle}</h3>
                    {getStatusBadge(ticket.status)}
                  </div>
                  
                  <div className="ticket-details">
                    <div className="ticket-info">
                      <div className="info-row">
                        <span className="icon">📍</span>
                        <span>{ticket.venue}</span>
                      </div>
                      <div className="info-row">
                        <span className="icon">📅</span>
                        <span>{ticket.date} {ticket.time}</span>
                      </div>
                      <div className="info-row">
                        <span className="icon">🎭</span>
                        <span>{ticket.seatInfo}</span>
                      </div>
                      <div className="info-row">
                        <span className="icon">💰</span>
                        <span>{ticket.ticketType} - {ticket.price}</span>
                      </div>
                    </div>
                    
                    <div className="ticket-qr">
                      <div className="qr-placeholder">
                        <span className="qr-icon">📱</span>
                        <p>QR Code</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="ticket-actions">
                    <button className="ticket-action-btn">
                      <span className="icon">📱</span>
                      顯示QR碼
                    </button>
                    <button className="ticket-action-btn">
                      <span className="icon">📤</span>
                      分享票券
                    </button>
                    <button className="ticket-action-btn">
                      <span className="icon">🔔</span>
                      設定提醒
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Quick Add Ticket */}
          <section className="glass-card">
            <h2 className="section-title">
              <span className="icon">➕</span>
              票券匯入/連結
            </h2>
            <div className="add-ticket-options">
              <button className="add-option">
                <span className="option-icon">🎭</span>
                <div className="option-content">
                  <h3>URBTIX 票券</h3>
                  <p>連結你的 URBTIX 帳戶</p>
                </div>
              </button>
              <button className="add-option">
                <span className="option-icon">🏢</span>
                <div className="option-content">
                  <h3>場館票頁</h3>
                  <p>匯入場館電子票券</p>
                </div>
              </button>
              <button className="add-option">
                <span className="option-icon">📧</span>
                <div className="option-content">
                  <h3>電子郵件</h3>
                  <p>從郵件匯入票券資訊</p>
                </div>
              </button>
            </div>
          </section>
        </>
      )}

      {/* Past Tickets */}
      {activeTab === 'past' && (
        <section className="glass-card">
          <h2 className="section-title">
            <span className="icon">📋</span>
            過往票券記錄
          </h2>
          <div className="past-tickets">
            <div className="empty-state">
              <span className="empty-icon">📋</span>
              <p>暫無過往票券記錄</p>
            </div>
          </div>
        </section>
      )}

      {/* Reminders */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">🔔</span>
          場次提醒
        </h2>
        <div className="reminders-list">
          {upcomingReminders.map(reminder => (
            <div key={reminder.id} className="reminder-item">
              <div className="reminder-content">
                <h3 className="reminder-title">{reminder.eventTitle}</h3>
                <p className="reminder-type">{reminder.reminderType}</p>
                <p className="reminder-time">{reminder.time}</p>
              </div>
              <div className="reminder-toggle">
                <input 
                  type="checkbox" 
                  checked={reminder.isActive}
                  onChange={() => {}}
                  className="toggle-switch"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Waitlist & Notifications */}
      <section className="glass-card">
        <h2 className="section-title">
          <span className="icon">⏳</span>
          放票/補票通知
        </h2>
        <div className="waitlist-options">
          <div className="waitlist-item">
            <div className="waitlist-content">
              <h3>Music Festival 2025</h3>
              <p>監控此活動的放票資訊</p>
            </div>
            <button className="btn-secondary">加入候補</button>
          </div>
          <div className="waitlist-item">
            <div className="waitlist-content">
              <h3>Christmas Concert</h3>
              <p>當有退票時立即通知</p>
            </div>
            <button className="btn-secondary">設定通知</button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Tickets;
