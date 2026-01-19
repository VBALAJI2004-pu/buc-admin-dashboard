import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { databaseService } from '../../services/databaseService';
import logo from '../../logo copy copy.jpg';
import './PublicHome.css';

const PublicHome = () => {
  const navigate = useNavigate();
  const [upcomingEvents, setUpcomingEvents] = useState([]);

  useEffect(() => {
    loadUpcomingEvents();
    // Refresh events every 5 seconds to catch new events from admin
    const interval = setInterval(() => {
      loadUpcomingEvents();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadUpcomingEvents = () => {
    const allEvents = databaseService.getEvents();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = allEvents
      .filter(event => {
        if (!event.isActive) return false;
        const eventDate = new Date(event.eventDate);
        eventDate.setHours(0, 0, 0, 0);
        return eventDate >= today;
      })
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))
      .slice(0, 3); // Show only 3 upcoming events

    setUpcomingEvents(upcoming);
  };

  return (
    <div className="public-home">
      <div className="hero-section">
        <div className="hero-content">
          <img src={logo} alt="BUC India Logo" className="hero-logo" />
          <h1 className="hero-title">BUC India</h1>
          <p className="hero-subtitle">Ride Together, Stand Together</p>
          <p className="hero-description">
            Join us for amazing biking events and adventures. Connect with fellow riders and create unforgettable memories.
          </p>
          <div className="hero-buttons">
            <button 
              onClick={() => navigate('/events')} 
              className="btn-primary"
            >
              View All Events
            </button>
            <button 
              onClick={() => navigate('/events')} 
              className="btn-secondary"
            >
              View Events & Register
            </button>
          </div>
        </div>
      </div>

      {upcomingEvents.length > 0 && (
        <div className="upcoming-events-section">
          <h2 className="section-title">Upcoming Events</h2>
          <div className="events-preview">
            {upcomingEvents.map(event => (
              <div key={event.id} className="event-preview-card">
                <div className="event-preview-header">
                  <h3>{event.title}</h3>
                  <span className="event-date-badge">
                    {new Date(event.eventDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                <p className="event-preview-description">
                  {event.description.length > 150 
                    ? event.description.substring(0, 150) + '...' 
                    : event.description}
                </p>
                <div className="event-preview-details">
                  <div className="detail-row">
                    <span className="detail-icon">📍</span>
                    <span>{event.location}</span>
                  </div>
                  {event.eventTime && (
                    <div className="detail-row">
                      <span className="detail-icon">🕐</span>
                      <span>{event.eventTime}</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => navigate(`/register/${event.id}`)}
                  className="event-register-btn"
                >
                  Register for this Event
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="features-section">
        <h2 className="section-title">Why Join BUC India?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🏍️</div>
            <h3>Amazing Rides</h3>
            <p>Join exciting biking events and explore new destinations with fellow riders.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Community</h3>
            <p>Connect with passionate bikers and build lasting friendships.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🎯</div>
            <h3>Adventure</h3>
            <p>Experience thrilling adventures and create unforgettable memories.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicHome;
